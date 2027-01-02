'use strict';
importScripts('shared.js');

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('settings', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbRun(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

const showTitle = () => chrome.action.setTitle({ title: MG.say('ジェスチャーの停止と設定', 'Turn gestures off or open settings', '停用手势或打开设置', 'Desactivar gestos o abrir la configuración', 'Gesten ausschalten oder Einstellungen öffnen', 'Désactiver les gestes ou ouvrir les paramètres', 'Desativar gestos ou abrir as configurações') });

let cached = null;
async function getSettings() {
  if (!cached) {
    const read = MG.sanitize(await dbRun('readonly', (s) => s.get('settings')));
    cached ??= read; // A save can finish while this waits.
    MG.useLanguage(cached.language);
    showTitle();
  }
  return cached;
}

async function saveSettings(raw) {
  const next = MG.sanitize(raw);
  await dbRun('readwrite', (s) => s.put(next, 'settings'));
  cached = next;
  if (MG.useLanguage(next.language)) showTitle();
  const tabs = await chrome.tabs.query({});
  const told = Promise.allSettled(tabs.map((t) => chrome.tabs.sendMessage(t.id, { type: 'settings', settings: next })));
  // A tab showing a dialog such as alert() doesn't answer until the dialog is closed.
  await Promise.race([told, new Promise((r) => setTimeout(r, 300))]);
  return next;
}

// Stored in IndexedDB because Chrome stops this script after about 30 seconds. One key per tab, so concurrent events
// don't overwrite each other.
const unseenKey = (id) => ['unseen', id];
const forgetUnseen = (key) => dbRun('readwrite', (s) => s.delete(key));
const allUnseen = () => IDBKeyRange.bound(['unseen'], ['unseen', Infinity]);

// Restored tabs are also created in the background but count as seen: unlike new tabs, they are neither loading nor
// have an opener. Tabs from window.open have an opener but may not be loading.
const isNew = (tab) => tab.status === 'loading' || tab.openerTabId !== undefined;
chrome.tabs.onCreated.addListener((tab) => { if (!tab.active && isNew(tab)) dbRun('readwrite', (s) => s.put(true, unseenKey(tab.id))); });
chrome.tabs.onActivated.addListener(({ tabId }) => forgetUnseen(unseenKey(tabId)));
chrome.tabs.onRemoved.addListener((id) => forgetUnseen(unseenKey(id)));
// Chrome can change a tab's id, for example when it frees memory.
chrome.tabs.onReplaced.addListener((added, removed) => dbRun('readwrite', (s) => {
  const req = s.get(unseenKey(removed));
  req.onsuccess = () => { if (req.result) { s.delete(unseenKey(removed)); s.put(true, unseenKey(added)); } };
  return req;
}));
// All tab ids change when Chrome restarts.
chrome.runtime.onStartup.addListener(() => forgetUnseen(allUnseen()));

const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];

const siblings = async (tab) => (await chrome.tabs.query({ windowId: tab.windowId })).sort((a, b) => a.index - b.index);
const activate = (tab) => chrome.tabs.update(tab.id, { active: true });
const others = (test) => async (tab) => (await siblings(tab)).filter((t) => t.id !== tab.id && !t.pinned && test(t, tab));
// The page shows how many tabs these actions close before they run.
const CLOSING = {
  closeLeft: others((t, tab) => t.index < tab.index),
  closeRight: others((t, tab) => t.index > tab.index),
  closeOthers: others(() => true),
  closeWindow: siblings,
  closeAllWindows: () => chrome.tabs.query({}),
};
const closeTabs = async (list) => chrome.tabs.remove((await list).map((t) => t.id));
const openNext = (tab, url, active, index = tab.index + 1) =>
  chrome.tabs.create({ url, active, windowId: tab.windowId, index, openerTabId: tab.id });
async function openLink(tab, url, active, index) {
  const made = await openNext(tab, url, active, index);
  // At the edge of a group, the index alone does not put the tab in the group.
  if (tab.groupId !== -1) await chrome.tabs.group({ groupId: tab.groupId, tabIds: [made.id] });
}
// Matches where Chrome puts a Ctrl+clicked link: after the tabs already opened from this one, in the same group. Tabs
// opened from a pinned tab go after all pinned tabs.
async function openBehind(tab, url) {
  const list = await siblings(tab);
  const pinned = list.filter((t) => t.pinned);
  const family = new Set([tab, ...(tab.pinned ? pinned : [])].map((t) => t.id));
  let index = tab.pinned ? pinned.length : tab.index + 1;
  for (let t; (t = list[index]) && family.has(t.openerTabId) && t.groupId === tab.groupId; index++) family.add(t.id);
  await openLink(tab, url, false, index);
}
const topInfo = (tab) => chrome.tabs.sendMessage(tab.id, { type: 'info' }, { frameId: 0 });

async function moveBy(tab, step) {
  const list = await siblings(tab);
  if (list.length < 2) return;
  await activate(list[(tab.index + step + list.length) % list.length]);
}

// lastAccessed is also set for tabs that were opened but never seen. Tabs in the same split view are visible together
// with nearly equal lastAccessed. splitViewId is -1 when not split and missing before Chrome 140.
async function activateRecent(tab) {
  const others = (await siblings(tab)).filter((t) => t.id !== tab.id && !(tab.splitViewId > -1 && t.splitViewId === tab.splitViewId));
  const unseen = new Set((await dbRun('readonly', (s) => s.getAllKeys(allUnseen()))).map(([, id]) => id));
  const [recent] = others.filter((t) => !unseen.has(t.id)).sort((a, b) => b.lastAccessed - a.lastAccessed);
  if (recent) await activate(recent);
}

const tellMoved = (from, to) =>
  Promise.allSettled([[from, 'left'], [to, 'arrived']].map(([t, kind]) => chrome.tabs.sendMessage(t.id, { type: 'frame', kind })));

async function activateAudible(tab) {
  const order = (a, b) => a.windowId - b.windowId || a.index - b.index;
  // audible stays true for muted tabs.
  const noisy = (await chrome.tabs.query({ audible: true, muted: false }))
    .filter((t) => t.id !== tab.id && t.incognito === tab.incognito).sort(order);
  if (!noisy.length) return 'silent';
  const next = noisy.find((t) => order(t, tab) > 0) ?? noisy[0];
  await activate(next);
  if (next.windowId === tab.windowId) return;
  const { state } = await chrome.windows.get(next.windowId);
  await chrome.windows.update(next.windowId, { focused: true, ...(state === 'minimized' && { state: 'normal' }) });
  await tellMoved(tab, next);
}

async function toggleGroup(tab) {
  if (tab.groupId !== -1) return void await chrome.tabs.ungroup(tab.id);
  const list = await siblings(tab);
  const near = [list[tab.index - 1], list[tab.index + 1]].find((t) => t && t.groupId !== -1);
  // Without windowId, Chrome makes the group in the last focused window and moves the tab there.
  await chrome.tabs.group({ tabIds: [tab.id], ...(near ? { groupId: near.groupId } : { createProperties: { windowId: tab.windowId } }) });
}

async function toggleMaximized(tab) {
  const win = await chrome.windows.get(tab.windowId);
  await chrome.windows.update(win.id, { state: win.state === 'maximized' ? 'normal' : 'maximized' });
}

async function toggleFullscreen(tab) {
  const wins = await chrome.windows.getAll();
  const win = wins.find((w) => w.id === tab.windowId);
  const saved = (await dbRun('readonly', (s) => s.get('maximizedBefore'))) ?? [];
  const next = saved.filter((id) => id !== win.id && wins.some((w) => w.id === id));
  if (win.state === 'maximized') next.push(win.id);
  await dbRun('readwrite', (s) => s.put(next, 'maximizedBefore'));
  const back = saved.includes(win.id) ? 'maximized' : 'normal';
  if (win.state !== 'fullscreen') return chrome.windows.update(win.id, { state: 'fullscreen' });
  await chrome.windows.update(win.id, { state: back });
  if (back !== 'maximized') return;
  // On macOS, leaving full screen is animated and ends at the normal size, so maximize again afterward.
  for (let i = 0; i < 30; i++) {
    const { state } = await chrome.windows.get(win.id);
    if (state === 'maximized') return;
    if (state === 'normal') await chrome.windows.update(win.id, { state: 'maximized' });
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function zoom(tab, up) {
  const now = await chrome.tabs.getZoom(tab.id);
  const next = up ? ZOOMS.find((z) => z > now + 0.01) : ZOOMS.findLast((z) => z < now - 0.01);
  if (next) await chrome.tabs.setZoom(tab.id, next);
}

const TAB_ACTIONS = {
  back: (t) => chrome.tabs.goBack(t.id),
  forward: (t) => chrome.tabs.goForward(t.id),
  reload: (t) => chrome.tabs.reload(t.id),
  reloadHard: (t) => chrome.tabs.reload(t.id, { bypassCache: true }),
  reloadAll: async (t) => Promise.all((await siblings(t)).map((x) => chrome.tabs.reload(x.id))),
  newTab: (t) => chrome.tabs.create({ windowId: t.windowId }),
  closeTab: (t) => chrome.tabs.remove(t.id),
  closeLeft: (t) => closeTabs(CLOSING.closeLeft(t)),
  closeRight: (t) => closeTabs(CLOSING.closeRight(t)),
  closeOthers: (t) => closeTabs(CLOSING.closeOthers(t)),
  leftTab: (t) => moveBy(t, -1),
  rightTab: (t) => moveBy(t, 1),
  recentTab: (t) => activateRecent(t),
  firstTab: async (t) => activate((await siblings(t))[0]),
  lastTab: async (t) => activate((await siblings(t)).at(-1)),
  pinTab: (t) => chrome.tabs.update(t.id, { pinned: !t.pinned }),
  muteTab: (t) => chrome.tabs.update(t.id, { muted: !t.mutedInfo.muted }),
  audibleTab: (t) => activateAudible(t),
  duplicateTab: (t) => chrome.tabs.duplicate(t.id),
  groupTab: (t) => toggleGroup(t),
  newWindow: (t) => chrome.windows.create({ incognito: t.incognito }),
  incognito: () => chrome.windows.create({ incognito: true }),
  closeWindow: (t) => chrome.windows.remove(t.windowId),
  closeAllWindows: async () => Promise.all((await chrome.windows.getAll()).map((w) => chrome.windows.remove(w.id))),
  minimize: (t) => chrome.windows.update(t.windowId, { state: 'minimized' }),
  maximize: (t) => toggleMaximized(t),
  fullscreen: (t) => toggleFullscreen(t),
  detachTab: async (t) => {
    if ((await siblings(t)).length < 2) return;
    await chrome.windows.create({ tabId: t.id, incognito: t.incognito });
    if (t.pinned) await chrome.tabs.update(t.id, { pinned: true });
  },
  mergeWindows: async (t) => {
    const wins = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
    for (const w of wins) {
      if (w.id === t.windowId || w.incognito !== t.incognito) continue;
      for (const x of w.tabs) {
        // Moving a tab ungroups it, and restoring the group's name and color needs a permission.
        if (x.groupId !== -1) continue;
        await chrome.tabs.move(x.id, { windowId: t.windowId, index: -1 });
        if (x.pinned) await chrome.tabs.update(x.id, { pinned: true });
      }
    }
  },
  zoomIn: (t) => zoom(t, true),
  zoomOut: (t) => zoom(t, false),
  zoomReset: (t) => chrome.tabs.setZoom(t.id, 0),
  viewSource: async (t) => openNext(t, 'view-source:' + (await topInfo(t)).url, true),
  openSettings: (t) => openNext(t, 'chrome://settings/', true),
  openHistory: (t) => openNext(t, 'chrome://history/', true),
  openDownloads: (t) => openNext(t, 'chrome://downloads/', true),
};

function openable(url) {
  try {
    const u = new URL(url);
    return ['http:', 'https:'].includes(u.protocol) || /^data:image\//i.test(url);
  } catch {
    return false;
  }
}

function fromOwnPage(sender) {
  if (!sender.url?.startsWith(chrome.runtime.getURL(''))) throw new Error('forbidden');
}

async function useSite(site, on) {
  const now = await getSettings();
  const rest = now.blockedSites.filter((s) => !MG.siteMatches(site, [s]));
  const next = await saveSettings({ ...now, blockedSites: on ? rest : [site, ...now.blockedSites] });
  // Open settings pages reload, so they don't later save their old list over this change.
  const channel = new BroadcastChannel('settings');
  channel.postMessage('saved');
  channel.close();
  return next;
}

const MENU_HINTS = 3;
async function useMenuHint() {
  const shown = await dbRun('readwrite', (s) => {
    const req = s.get('menuHints');
    req.onsuccess = () => { if (!(req.result >= MENU_HINTS)) s.put((req.result ?? 0) + 1, 'menuHints'); };
    return req;
  });
  return !(shown >= MENU_HINTS);
}

const HANDLERS = {
  menuHint: () => useMenuHint(),
  getSettings: () => getSettings(),
  saveSettings: (msg, sender) => {
    fromOwnPage(sender);
    return saveSettings(msg.settings);
  },
  useSite: (msg, sender) => {
    fromOwnPage(sender);
    return useSite(msg.site, msg.on);
  },
  tab: async (msg, sender) => {
    if (!Object.hasOwn(TAB_ACTIONS, msg.action)) throw new Error('unknown action');
    const tab = await chrome.tabs.get(sender.tab.id);
    const result = await TAB_ACTIONS[msg.action](tab);
    const [now] = await chrome.tabs.query({ windowId: tab.windowId, active: true }).catch(() => []);
    if (now && now.id !== tab.id) await tellMoved(tab, now);
    return { silent: result === 'silent' };
  },
  countClosing: async (msg, sender) => {
    if (!Object.hasOwn(CLOSING, msg.action)) throw new Error('unknown action');
    return (await CLOSING[msg.action](await chrome.tabs.get(sender.tab.id))).length;
  },
  open: async (msg, sender) => {
    if (!openable(msg.url)) throw new Error('unsupported url');
    const tab = await chrome.tabs.get(sender.tab.id);
    await (msg.background ? openBehind(tab, msg.url) : openLink(tab, msg.url, true));
  },
  topInfo: (msg, sender) => topInfo(sender.tab),
  exitPip: (msg, sender) => chrome.tabs.sendMessage(sender.tab.id, { type: 'exitPip' }),
  frames: ({ kind, x, y }, sender) => chrome.tabs.sendMessage(sender.tab.id, { type: 'frame', kind, x, y }),
  dragStart: (msg, sender) => {
    chrome.tabs.sendMessage(sender.tab.id, { type: 'frame', kind: 'drag', from: sender.frameId }).catch(() => {});
    return chrome.tabs.getZoom(sender.tab.id);
  },
  dragTo: ({ to, t, x, y, near, accepted, drop }, sender) => chrome.tabs.sendMessage(sender.tab.id, { type: 'frame', kind: 'dragTo', t, x, y, near, accepted, drop }, { frameId: to }),
  top: (msg, sender) => chrome.tabs.sendMessage(sender.tab.id, { type: 'run', action: msg.action }, { frameId: 0 }),
};

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !Object.hasOwn(HANDLERS, msg?.type)) return false;
  (async () => {
    try {
      reply({ ok: true, value: await HANDLERS[msg.type](msg, sender) });
    } catch (error) {
      reply({ ok: false, error: String(error?.message ?? error) });
    }
  })();
  return true;
});

getSettings().catch(showTitle);
