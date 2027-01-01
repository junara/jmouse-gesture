const MG = (() => {
  'use strict';

  const lang = /^ja\b/i.test(navigator.language) ? 'ja' : 'en';
  const say = (ja, en) => (lang === 'ja' ? ja : en);

  // where: tab = background.js / scroll = frame where the gesture started / top = top-level page / copy = clipboard
  const ACTIONS = {
    none: { label: say('何もしない', 'Do nothing'), group: say('その他', 'Other'), where: 'none' },
    back: { label: say('戻る', 'Back'), group: say('移動', 'Navigation'), where: 'tab' },
    forward: { label: say('進む', 'Forward'), group: say('移動', 'Navigation'), where: 'tab' },
    parentUrl: { label: say('親URLへ', 'Go to parent URL'), group: say('移動', 'Navigation'), where: 'top' },
    prevChapter: { label: say('前の章へ', 'Previous chapter'), group: say('移動', 'Navigation'), where: 'top' },
    nextChapter: { label: say('次の章へ', 'Next chapter'), group: say('移動', 'Navigation'), where: 'top' },
    reload: { label: say('再読み込み', 'Reload'), group: say('読み込み', 'Loading'), where: 'tab' },
    reloadHard: { label: say('キャッシュを使わず再読み込み', 'Reload without cache'), group: say('読み込み', 'Loading'), where: 'tab' },
    reloadAll: { label: say('全タブを再読み込み', 'Reload all tabs'), group: say('読み込み', 'Loading'), where: 'tab' },
    stop: { label: say('読み込みを停止', 'Stop loading'), group: say('読み込み', 'Loading'), where: 'top' },
    scrollUp: { label: say('上へスクロール', 'Scroll up'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollDown: { label: say('下へスクロール', 'Scroll down'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollLeft: { label: say('左へスクロール', 'Scroll left'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollRight: { label: say('右へスクロール', 'Scroll right'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollTop: { label: say('最上部へ', 'Go to top'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollBottom: { label: say('最下部へ', 'Go to bottom'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    scrollReturn: { label: say('移動前の位置へ戻る', 'Return to the previous position'), group: say('スクロール', 'Scrolling'), where: 'scroll' },
    newTab: { label: say('新しいタブ', 'New tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    closeTab: { label: say('タブを閉じる', 'Close tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    closeLeft: { label: say('左側のタブをすべて閉じる', 'Close all tabs to the left'), group: say('タブ', 'Tabs'), where: 'tab' },
    closeRight: { label: say('右側のタブをすべて閉じる', 'Close all tabs to the right'), group: say('タブ', 'Tabs'), where: 'tab' },
    closeOthers: { label: say('他のタブを閉じる', 'Close other tabs'), group: say('タブ', 'Tabs'), where: 'tab' },
    leftTab: { label: say('左のタブ', 'Tab to the left'), group: say('タブ', 'Tabs'), where: 'tab' },
    rightTab: { label: say('右のタブ', 'Tab to the right'), group: say('タブ', 'Tabs'), where: 'tab' },
    recentTab: { label: say('直前に見ていたタブ', 'Previously viewed tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    firstTab: { label: say('最初のタブ', 'First tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    lastTab: { label: say('最後のタブ', 'Last tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    pinTab: { label: say('タブを固定・解除', 'Pin or unpin tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    muteTab: { label: say('タブをミュート・解除', 'Mute or unmute tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    audibleTab: { label: say('音が出ているタブ', 'Tab playing sound'), group: say('タブ', 'Tabs'), where: 'tab' },
    duplicateTab: { label: say('タブを複製', 'Duplicate tab'), group: say('タブ', 'Tabs'), where: 'tab' },
    newWindow: { label: say('新しいウィンドウ', 'New window'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    incognito: { label: say('シークレットウィンドウ', 'Incognito window'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    closeWindow: { label: say('ウィンドウを閉じる', 'Close window'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    closeAllWindows: { label: say('全ウィンドウを閉じる', 'Close all windows'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    minimize: { label: say('最小化', 'Minimize'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    maximize: { label: say('最大化・元に戻す', 'Maximize or restore'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    fullscreen: { label: say('全画面・元に戻す', 'Full screen or restore'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    detachTab: { label: say('タブを別ウィンドウに分離', 'Move tab to a new window'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    mergeWindows: { label: say('全ウィンドウのタブを結合', 'Merge tabs from all windows'), group: say('ウィンドウ', 'Windows'), where: 'tab' },
    zoomIn: { label: say('ズームイン', 'Zoom in'), group: say('表示', 'View'), where: 'tab' },
    zoomOut: { label: say('ズームアウト', 'Zoom out'), group: say('表示', 'View'), where: 'tab' },
    zoomReset: { label: say('ズームを元に戻す', 'Reset zoom'), group: say('表示', 'View'), where: 'tab' },
    viewSource: { label: say('ページのソースを表示', 'View page source'), group: say('表示', 'View'), where: 'tab' },
    copyUrl: { label: say('URLをコピー', 'Copy URL'), group: say('コピー', 'Copy'), where: 'copy' },
    copyTitle: { label: say('タイトルをコピー', 'Copy title'), group: say('コピー', 'Copy'), where: 'copy' },
    copyLink: { label: say('リンクとしてコピー', 'Copy as a link'), group: say('コピー', 'Copy'), where: 'copy' },
    openSettings: { label: say('Chromeの設定', 'Chrome settings'), group: say('Chromeのページ', 'Chrome pages'), where: 'tab' },
    openHistory: { label: say('履歴', 'History'), group: say('Chromeのページ', 'Chrome pages'), where: 'tab' },
    openDownloads: { label: say('ダウンロード', 'Downloads'), group: say('Chromeのページ', 'Chrome pages'), where: 'tab' },
  };

  const DRAG_ACTIONS = {
    text: { copyText: say('文字をコピー', 'Copy the text') },
    link: {
      openFront: say('新しいタブで開いて切り替える', 'Open in a new tab and switch to it'),
      openBack: say('新しいタブを背面で開く', 'Open in a background tab'),
      copyText: say('リンクの文字をコピー', 'Copy the link text'),
      copyUrl: say('リンクのURLをコピー', 'Copy the link URL'),
    },
    image: {
      openFront: say('新しいタブで開いて切り替える', 'Open in a new tab and switch to it'),
      openBack: say('新しいタブを背面で開く', 'Open in a background tab'),
      copyUrl: say('画像のURLをコピー', 'Copy the image URL'),
    },
  };

  const g = (dirs, action) => ({ enabled: true, dirs, action, sites: [] });
  const d = (dirs, action) => ({ enabled: true, dirs, action });

  const DEFAULTS = {
    version: 1,
    gestures: [
      g('L', 'back'), g('R', 'forward'), g('U', 'scrollTop'), g('D', 'scrollBottom'),
      g('URU', 'scrollUp'), g('DUD', 'scrollDown'), g('LDL', 'scrollLeft'), g('RDR', 'scrollRight'),
      g('UD', 'reload'), g('UDR', 'reloadHard'), g('UDL', 'reloadAll'), g('RL', 'stop'),
      g('DR', 'closeTab'), g('DL', 'newTab'), g('LU', 'leftTab'), g('RU', 'rightTab'),
      g('LUL', 'firstTab'), g('RUR', 'lastTab'), g('LUR', 'pinTab'), g('LUD', 'duplicateTab'),
      g('DLD', 'closeLeft'), g('DRD', 'closeRight'), g('DRL', 'closeOthers'),
      g('DLR', 'newWindow'), g('DRU', 'incognito'), g('URL', 'closeWindow'), g('URDLU', 'closeAllWindows'),
      g('RDL', 'minimize'), g('RUL', 'maximize'), g('RUD', 'fullscreen'),
      g('ULU', 'detachTab'), g('ULD', 'mergeWindows'),
      g('DUR', 'zoomIn'), g('DUL', 'zoomOut'), g('DU', 'zoomReset'), g('DLU', 'viewSource'),
      g('LDR', 'copyUrl'), g('LDU', 'copyTitle'),
      g('RLU', 'parentUrl'), g('LRL', 'prevChapter'), g('RLR', 'nextChapter'),
      g('RDRU', 'openSettings'), g('RDLD', 'openHistory'), g('RDRD', 'openDownloads'),
    ],
    drag: {
      text: [d('R', 'copyText')],
      link: [d('U', 'openFront'), d('D', 'openBack'), d('R', 'copyUrl'), d('L', 'copyText')],
      image: [d('U', 'openFront'), d('D', 'openBack'), d('R', 'copyUrl')],
    },
    wheel: {
      right: { enabled: true, up: 'leftTab', down: 'rightTab' },
      left: { enabled: true, up: 'scrollUp', down: 'scrollDown' },
    },
    rocker: {
      right: { enabled: true, action: 'back' },
      left: { enabled: true, action: 'forward' },
    },
    scroll: { enabled: false, speed: 1, accel: 1, smooth: 150 },
    ui: { trail: true, label: true, guide: true, color: '#2f6fed', width: 3 },
    minLength: 16,
    blockedSites: [],
    cursor: { enabled: false, image: '' },
  };

  function normalizeSite(text) {
    let s = String(text).trim().toLowerCase();
    if (!s) return '';
    s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\*\./, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');
    try {
      const host = new URL('http://' + s).hostname;
      return /^(?:[a-z0-9_](?:[a-z0-9_.-]*[a-z0-9_])?|\[[0-9a-f:.]+\])$/.test(host) ? host : '';
    } catch {
      return '';
    }
  }

  const siteMatches = (host, sites) => sites.some((s) => host === s || host.endsWith('.' + s));

  const validDirs = (v) => typeof v === 'string' && /^[LRUD]{1,8}$/.test(v) && !/(.)\1/.test(v);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const bool = (v, def) => (typeof v === 'boolean' ? v : def);
  const num = (v, min, max, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  const act = (v, def) => (typeof v === 'string' && Object.hasOwn(ACTIONS, v) ? v : def);
  const siteList = (v) => (Array.isArray(v) ? [...new Set(v.slice(0, 500).map(normalizeSite).filter(Boolean))] : []);

  function sanitize(raw) {
    const r = obj(raw);
    const D = DEFAULTS;
    const out = structuredClone(D);

    if (Array.isArray(r.gestures)) {
      out.gestures = r.gestures.slice(0, 300).map(obj)
        .filter((x) => validDirs(x.dirs) && act(x.action, null))
        .map((x) => ({ enabled: bool(x.enabled, true), dirs: x.dirs, action: x.action, sites: siteList(x.sites), limited: Array.isArray(x.sites) && x.sites.length > 0 }))
        // If none of the sites is readable, drop the gesture instead of widening it to all sites.
        .filter((x) => !x.limited || x.sites.length)
        .map(({ enabled, dirs, action, sites }) => ({ enabled, dirs, action, sites }));
    }
    for (const kind of Object.keys(DRAG_ACTIONS)) {
      const list = obj(r.drag)[kind];
      if (!Array.isArray(list)) continue;
      const seen = new Set();
      out.drag[kind] = list.slice(0, 100).map(obj)
        .filter((x) => validDirs(x.dirs) && typeof x.action === 'string' && Object.hasOwn(DRAG_ACTIONS[kind], x.action))
        .map((x) => ({ enabled: bool(x.enabled, true), dirs: x.dirs, action: x.action }))
        .filter((x) => !x.enabled || (!seen.has(x.dirs) && seen.add(x.dirs)));
    }
    for (const side of ['right', 'left']) {
      const w = obj(obj(r.wheel)[side]);
      const k = obj(obj(r.rocker)[side]);
      out.wheel[side] = {
        enabled: bool(w.enabled, D.wheel[side].enabled),
        up: act(w.up, D.wheel[side].up),
        down: act(w.down, D.wheel[side].down),
      };
      out.rocker[side] = { enabled: bool(k.enabled, D.rocker[side].enabled), action: act(k.action, D.rocker[side].action) };
    }
    const s = obj(r.scroll);
    out.scroll = {
      enabled: bool(s.enabled, D.scroll.enabled),
      speed: num(s.speed, 0.2, 5, D.scroll.speed),
      accel: num(s.accel, 1, 5, D.scroll.accel),
      smooth: num(s.smooth, 0, 600, D.scroll.smooth),
    };
    const u = obj(r.ui);
    out.ui = {
      trail: bool(u.trail, D.ui.trail),
      label: bool(u.label, D.ui.label),
      guide: bool(u.guide, D.ui.guide),
      color: typeof u.color === 'string' && /^#[0-9a-f]{6}$/i.test(u.color) ? u.color : D.ui.color,
      width: num(u.width, 1, 12, D.ui.width),
    };
    out.minLength = num(r.minLength, 8, 80, D.minLength);
    out.blockedSites = siteList(r.blockedSites);
    const c = obj(r.cursor);
    const image = typeof c.image === 'string' && c.image.length < 60000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(c.image) ? c.image : '';
    out.cursor = { enabled: bool(c.enabled, false) && !!image, image };
    return out;
  }

  function duplicateGestures(list) {
    const seen = new Map();
    const dup = new Set();
    for (const x of list) {
      if (!x.enabled) continue;
      const keys = x.sites.length ? x.sites : ['*'];
      for (const key of keys) {
        const id = x.dirs + '|' + key;
        if (seen.has(id)) dup.add(x.dirs);
        seen.set(id, true);
      }
    }
    return [...dup];
  }

  function findGesture(list, dirs, host) {
    return list.find((x) => x.enabled && x.dirs === dirs && x.sites.length && siteMatches(host, x.sites))
      || list.find((x) => x.enabled && x.dirs === dirs && !x.sites.length)
      || null;
  }

  function nextGestures(list, dirs, host) {
    const shapes = [...new Set(list.map((x) => x.dirs))].filter((s) => s.length > dirs.length && s.startsWith(dirs));
    return shapes.sort((a, b) => a.length - b.length || (a < b ? -1 : 1))
      .map((s) => findGesture(list, s, host))
      .filter((x) => x && x.action !== 'none');
  }

  class Recognizer {
    constructor(x, y, minLength) {
      this.min = minLength;
      this.anchor = { x, y };
      this.points = [{ x, y }];
      this.dirs = '';
    }
    add(x, y) {
      this.points.push({ x, y });
      const dx = x - this.anchor.x;
      const dy = y - this.anchor.y;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      const len = Math.hypot(dx, dy);
      if (len < this.min) return;
      if (Math.max(ax, ay) < 1.5 * Math.min(ax, ay) && len < this.min * 3) return;
      const dir = ax > ay ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
      if (!this.dirs.endsWith(dir)) this.dirs += dir;
      this.anchor = { x, y };
    }
  }

  const ARROWS = { L: '←', R: '→', U: '↑', D: '↓' };
  const arrows = (dirs) => [...dirs].map((c) => ARROWS[c]).join('');

  return { lang, say, ACTIONS, DRAG_ACTIONS, DEFAULTS, sanitize, normalizeSite, siteMatches, duplicateGestures, findGesture, nextGestures, Recognizer, arrows };
})();
