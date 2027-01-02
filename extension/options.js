'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const LISTS = { gestures: '#gestures', text: '#drag-text', link: '#drag-link', image: '#drag-image' };

const { say, quote } = MG;

const pageTexts = new Map(PAGE_TEXTS.map((texts) => [texts[0], texts]));
const translated = $$('title, body *').flatMap((el) => [
  ...(el.childElementCount ? [] : [[el.textContent, (text) => { el.textContent = text; }]]),
  ...['aria-label', 'alt'].map((name) => [el.getAttribute(name), (text) => el.setAttribute(name, text)]),
]).filter(([text]) => pageTexts.has(text)).map(([text, put]) => [pageTexts.get(text), put]);
// Hidden until the language is known, so the page doesn't flash in another one.
document.documentElement.style.visibility = 'hidden';
function translatePage() {
  document.documentElement.lang = MG.lang;
  for (const [texts, put] of translated) put(say(...texts));
  document.documentElement.style.visibility = '';
}

const covered = new ResizeObserver(() => {
  const header = $('header');
  document.documentElement.style.setProperty('--title', `${$('h1').offsetHeight}px`);
  const height = header.offsetHeight + parseFloat(getComputedStyle(header).top) + ($('#status.bad')?.offsetHeight ?? 0);
  document.documentElement.style.setProperty('--covered', `${height}px`);
});
for (const el of ['header', 'h1', '#status']) covered.observe($(el));

let settings;
let stored;
let timer = 0;
let saveCount = 0;
let cursorSource = null;
const channel = new BroadcastChannel('settings');
channel.onmessage = () => {
  unsaved = false;
  location.reload();
};
let unsaved = false;
addEventListener('pagehide', () => {
  if (unsaved) chrome.runtime.sendMessage({ type: 'saveSettings', settings });
});

function markError(el, text) {
  if (text) {
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-description', text);
    el.removeAttribute('aria-describedby'); // aria-description is ignored when aria-describedby is present.
  } else {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-description');
    if (el.id) el.setAttribute('aria-describedby', `${el.id}-note`);
  }
}

function status(text, bad = false) {
  $('#status').textContent = text;
  $('#status').classList.toggle('bad', bad);
}

// Setting the same text again would make a live region speak again.
function tell(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

async function request(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error ?? say('応答がありません', 'No response', '没有响应', 'Sin respuesta', 'Keine Antwort', 'Aucune réponse', 'Sem resposta'));
  return res.value;
}

const listOf = (kind) => (kind === 'gestures' ? settings.gestures : settings.drag[kind]);

function clashes(kind, item, dirs = item.dirs) {
  const entry = (x) => ({ enabled: x.enabled, dirs, sites: x.sites ?? [] });
  return listOf(kind).filter((x) => x !== item && x.dirs === dirs && MG.duplicateGestures([entry(item), entry(x)]).length);
}

function markDuplicates() {
  let first = '';
  for (const [kind, sel] of Object.entries(LISTS)) {
    $$(`${sel} tbody tr`).forEach((tr, i) => {
      const item = listOf(kind)[i];
      const others = clashes(kind, item);
      tr.classList.toggle('dup', others.length > 0);
      $('.dirs', tr).ariaDescription = others.length ? say('ほかの割り当てと方向が重なっています', 'Another action uses the same direction', '与其他操作的方向重复', 'Otra acción usa la misma dirección', 'Eine andere Aktion verwendet dieselbe Richtung', 'Une autre action utilise la même direction', 'Outra ação usa a mesma direção') : null;
      if (!others.length) return;
      const actions = [item, ...others].map((x) => actionName(kind, x));
      const [way, arrows] = [dirNames(item.dirs), MG.arrows(item.dirs)];
      first ||= say(
        `${kindName(kind)}の「${way}」(${arrows})が、${actions.join('')}で重なっています。`,
        `${kindName(kind)}: ${actions.join(' and ')} use the same direction, ${way} (${arrows}).`,
        `${kindName(kind)}：${actions.join('、')}使用了相同的方向：${way}（${arrows}）。`,
        `${kindName(kind)}: ${actions.join(', ')} usan la misma dirección: ${way} (${arrows}).`,
        `${kindName(kind)}: ${actions.join(', ')} verwenden dieselbe Richtung: ${way} (${arrows}).`,
        `${kindName(kind)} : ${actions.join(', ')} utilisent la même direction : ${way} (${arrows}).`,
        `${kindName(kind)}: ${actions.join(', ')} usam a mesma direção: ${way} (${arrows}).`,
      );
    });
  }
  return first;
}

let undo = null;
function offerUndo(fn) {
  undo = fn;
  $('#undo').hidden = !fn;
}
$('#undo').addEventListener('click', () => undo());
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return;
  if (e.target.matches(':read-write') || $('dialog[open]')) return;
  // Chrome's own undo would change an unfocused text field without a change event, so the page would not save it.
  e.preventDefault();
  if (!e.repeat) undo?.();
});

function invalid(el, text) {
  markError(el, text);
  changed();
}

async function save(value) {
  const copy = structuredClone(value);
  await request({ type: 'saveSettings', settings: copy });
  stored = copy;
  channel.postMessage('saved');
}

// An error on the page stops saving, so put back what was stored before the undone step.
async function changedBack(before) {
  changed();
  if (unsaved) return;
  try {
    await save(before);
  } catch (error) {
    status(say('保存できませんでした: ', 'Could not save: ', '无法保存：', 'No se pudo guardar: ', 'Speichern nicht möglich: ', 'Enregistrement impossible : ', 'Não foi possível salvar: ') + error.message, true);
  }
}

function changed() {
  offerUndo(null);
  clearTimeout(timer);
  const count = ++saveCount;
  unsaved = false;
  const wrong = $('[aria-invalid=true]');
  if (wrong) {
    status(wrong.getAttribute('aria-description') + say('直すと、ほかの変更も保存します。', ' Your other changes will be saved once you fix this.', '修正后，其他更改也会保存。', ' Cuando lo corrija, se guardarán también los demás cambios.', ' Sobald Sie das korrigieren, werden auch die anderen Änderungen gespeichert.', ' Une fois cette erreur corrigée, les autres modifications seront aussi enregistrées.', ' Quando você corrigir isso, as outras alterações também serão salvas.'), true);
    markDuplicates();
    return;
  }
  const clash = markDuplicates();
  if (clash) {
    status(clash + say('左に太い線が付いた項目を直すと、変更を保存します。', ' Your changes will be saved once you fix the items marked with a thick line on the left.', '修正左侧带粗线的项目后，更改才会保存。', ' Los cambios se guardarán cuando corrija los elementos marcados con una línea gruesa a la izquierda.', ' Die Änderungen werden gespeichert, sobald Sie die Einträge mit dem dicken Strich links korrigieren.', ' Les modifications seront enregistrées une fois corrigés les éléments marqués d’un trait épais à gauche.', ' As alterações serão salvas quando você corrigir os itens marcados com uma linha grossa à esquerda.'), true);
    return;
  }
  status(say('保存しています', 'Saving', '正在保存', 'Guardando', 'Wird gespeichert', 'Enregistrement en cours', 'Salvando'));
  unsaved = true;
  timer = setTimeout(async () => {
    unsaved = false;
    try {
      await save(settings);
      if (count !== saveCount) return;
      if (MG.useLanguage(settings.language)) {
        translatePage();
        render();
      }
      status(say('保存しました', 'Saved', '已保存', 'Guardado', 'Gespeichert', 'Enregistré', 'Salvo'));
    } catch (error) {
      if (count === saveCount) status(say('保存できませんでした: ', 'Could not save: ', '无法保存：', 'No se pudo guardar: ', 'Speichern nicht möglich: ', 'Enregistrement impossible : ', 'Não foi possível salvar: ') + error.message, true);
    }
  }, 300);
}

function actionSelect(select, value, actions = Object.entries(MG.ACTIONS)) {
  const groups = Map.groupBy(actions, ([, a]) => a.group);
  select.replaceChildren(...[...groups].map(([name, items]) => {
    const group = document.createElement('optgroup');
    group.label = name;
    group.append(...items.map(([id, a]) => new Option(a.label, id)));
    return group;
  }));
  select.value = value;
}

function kindActions(select, kind, value) {
  if (kind === 'gestures') actionSelect(select, value);
  else select.replaceChildren(...Object.entries(MG.DRAG_ACTIONS[kind]).map(([id, label]) => new Option(label, id)));
  select.value = value;
}

// A group's value is its first action, because its name differs by language.
function filterSelect(select) {
  const { value } = select;
  const group = document.createElement('optgroup');
  group.label = say('操作の種類', 'Type of action', '操作类型', 'Tipo de acción', 'Art der Aktion', 'Type d’action', 'Tipo de ação');
  const groups = Map.groupBy(Object.entries(MG.ACTIONS).filter(([id]) => id !== 'none'), ([, a]) => a.group);
  group.append(...[...groups].map(([name, [[first]]]) => new Option(name, first)));
  $('optgroup', select)?.remove();
  select.append(group);
  select.value = value;
}

const LANGUAGE_NAMES = { ja: '日本語', en: 'English', 'zh-CN': '中文(简体)', es: 'Español', de: 'Deutsch', fr: 'Français', 'pt-BR': 'Português (Brasil)' };
function languageSelect(select, value) {
  const auto = new Option(say('自動(Chromeに合わせる)', 'Automatic (same as Chrome)', '自动（与Chrome一致）', 'Automático (igual que Chrome)', 'Automatisch (wie Chrome)', 'Automatique (comme Chrome)', 'Automático (igual ao Chrome)'), 'auto');
  select.replaceChildren(auto, ...Object.entries(LANGUAGE_NAMES).map(([lang, name]) => Object.assign(new Option(name, lang), { lang })));
  select.value = value;
}

const kindName = (kind) => ({ gestures: say('右ボタン', 'Right button', '右键', 'Botón derecho', 'Rechte Taste', 'Bouton droit', 'Botão direito'), text: say('文字', 'Text', '文字', 'Texto', 'Text', 'Texte', 'Texto'), link: say('リンク', 'Links', '链接', 'Enlaces', 'Links', 'Liens', 'Links'), image: say('画像', 'Images', '图片', 'Imágenes', 'Bilder', 'Images', 'Imagens') })[kind];
const dirName = (dir) => ({ L: say('左', 'left', '左', 'izquierda', 'links', 'gauche', 'esquerda'), R: say('右', 'right', '右', 'derecha', 'rechts', 'droite', 'direita'), U: say('上', 'up', '上', 'arriba', 'oben', 'haut', 'cima'), D: say('下', 'down', '下', 'abajo', 'unten', 'bas', 'baixo') })[dir];
const dirNames = (dirs, separator = say('、', ', ', '、', ', ', ', ', ', ', ', ')) => [...dirs].map((c) => dirName(c)).join(separator);
const actionLabel = (kind, item) => (kind === 'gestures' ? MG.gestureLabel(item) : MG.DRAG_ACTIONS[kind][item.action]);
const actionName = (kind, item) => quote(actionLabel(kind, item));
const rowName = (kind, item) => [kindName(kind), dirNames(item.dirs), ...(item.sites ?? [])].join(' ');

// Delete, the dialog and adding move focus to another control, which a held Enter would press.
const ignoreRepeat = (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); };

function row(kind, item) {
  const tr = document.createElement('tr');
  const cell = (node) => tr.insertCell().append(node);

  const use = document.createElement('input');
  use.type = 'checkbox';
  use.checked = item.enabled;
  use.addEventListener('change', () => {
    item.enabled = use.checked;
    changed();
  });
  cell(use);

  const dirs = document.createElement('button');
  dirs.type = 'button';
  dirs.className = 'dirs';
  dirs.textContent = MG.arrows(item.dirs);
  dirs.addEventListener('keydown', ignoreRepeat);
  dirs.addEventListener('click', async () => {
    const next = await edit(kind, item);
    if (!next) return;
    item.dirs = next.dirs;
    dirs.textContent = MG.arrows(item.dirs);
    nameControls();
    changed();
  });
  cell(dirs);

  const select = document.createElement('select');
  kindActions(select, kind, item.action);
  select.addEventListener('change', () => {
    item.action = select.value;
    showAddress();
    if (kind === 'gestures') tellCount();
    changed();
  });
  cell(select);

  let address = null;
  function showAddress() {
    if (item.action !== 'openPage') {
      address?.remove();
      address = null;
    }
    if (item.action !== 'openPage' || address) return;
    const wrong = () => say('開くページのURLを、https://から書いてください。長すぎるURLは使えません。', 'Enter the URL of the page to open, starting with https://. Very long URLs cannot be used.', '请填写要打开的网页的网址，以https://开头。网址不能过长。', 'Escriba la URL de la página que se abrirá, empezando por https://. No se admiten URL demasiado largas.', 'Geben Sie die URL der Seite ein, die geöffnet werden soll, beginnend mit https://. Zu lange URLs sind nicht möglich.', 'Saisissez l’URL de la page à ouvrir, en commençant par https://. Les URL trop longues ne sont pas acceptées.', 'Digite a URL da página a ser aberta, começando com https://. URLs longas demais não são aceitas.');
    address = document.createElement('input');
    address.inputMode = 'url';
    address.placeholder = say('ページのURL', 'Page URL', '网页的网址', 'URL de la página', 'URL der Seite', 'URL de la page', 'URL da página');
    address.autocomplete = 'off';
    address.spellcheck = false;
    address.value = item.url ?? '';
    if (!item.url) markError(address, wrong());
    address.addEventListener('change', () => {
      const url = MG.pageUrl(address.value);
      if (!url) return invalid(address, wrong());
      markError(address, '');
      item.url = url;
      address.value = url;
      changed();
    });
    select.after(address);
    nameControls();
  }

  let sites = null;
  if (kind === 'gestures') {
    sites = document.createElement('input');
    sites.placeholder = say('すべてのサイト', 'All sites', '所有网站', 'Todos los sitios', 'Alle Websites', 'Tous les sites', 'Todos os sites');
    sites.spellcheck = false;
    sites.value = item.sites.join(', ');
    sites.addEventListener('change', () => {
      const words = sites.value.split(/[\s,、，]+/).filter(Boolean);
      const valid = words.map(MG.normalizeSite).filter(Boolean);
      // Don't save unreadable sites: dropping them could widen the gesture to all sites.
      if (valid.length !== words.length) {
        invalid(sites, say('対象サイトを読み取れません。example.comのように書いてください。', 'Could not read the sites. Enter them in the form example.com.', '无法识别网站。请按example.com的格式填写。', 'No se pudieron leer los sitios. Escríbalos con el formato example.com.', 'Die Websites konnten nicht gelesen werden. Geben Sie sie in der Form example.com ein.', 'Impossible de lire les sites. Saisissez-les sous la forme example.com.', 'Não foi possível ler os sites. Digite-os no formato example.com.'));
        return;
      }
      markError(sites, '');
      item.sites = [...new Set(valid)];
      sites.value = item.sites.join(', ');
      nameControls();
      changed();
    });
    cell(sites);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = say('削除', 'Delete', '删除', 'Eliminar', 'Löschen', 'Supprimer', 'Excluir');
  del.addEventListener('keydown', ignoreRepeat);
  del.addEventListener('click', (e) => {
    const list = listOf(kind);
    const storedBefore = stored;
    const index = list.indexOf(item);
    const body = tr.parentNode;
    const shown = [...body.rows].filter((r) => !r.hidden);
    const at = shown.indexOf(tr);
    const near = shown[at + 1] ?? shown[at - 1];
    list.splice(index, 1);
    tr.remove();
    if (e.detail) {
      // Focus moved by a mouse click is not visible, so focus the row instead of a button that Space would press.
      const place = near ?? body.parentNode;
      place.tabIndex = -1;
      place.focus({ preventScroll: true });
    } else {
      (near ? $('td:last-child button', near) : $(`[data-add="${kind}"]`)).focus();
    }
    tellCount();
    changed();
    offerUndo(() => {
      list.splice(index, 0, item);
      // A new row would lose an unreadable site and save the gesture for all sites.
      body.insertBefore(tr, body.rows[index] ?? null);
      filterGestures();
      tr.hidden = false;
      tr.tabIndex = -1;
      tr.focus();
      changedBack(storedBefore);
    });
  });
  cell(del);

  function nameControls() {
    const name = rowName(kind, item);
    use.ariaLabel = `${say('使う', 'Use', '使用', 'Usar', 'Aktiv', 'Utiliser', 'Usar')} ${name}`;
    dirs.ariaLabel = `${dirs.textContent} ${name}`;
    select.ariaLabel = `${say('操作', 'Action', '操作', 'Acción', 'Aktion', 'Action', 'Ação')} ${name}`;
    if (address) address.ariaLabel = `${say('開くページのURL', 'URL to open', '要打开的网址', 'URL que se abrirá', 'Zu öffnende URL', 'URL à ouvrir', 'URL a abrir')} ${name}`;
    if (sites) sites.ariaLabel = `${say('対象サイト', 'Sites', '网站', 'Sitios', 'Websites', 'Sites', 'Sites')} ${name}`;
    del.ariaLabel = `${del.textContent} ${name}`;
  }
  nameControls();
  showAddress();
  return tr;
}

const getPath = (path) => path.split('.').reduce((o, k) => o[k], settings);
function setPath(path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], settings)[last] = value;
}

const plain = (text) => text.normalize('NFKC').toLowerCase().replace(/,\s+/g, ',');
const searchWords = () => plain($('#search').value).split(/\s+/).filter(Boolean);
const inFilter = (filter, action, enabled) => !filter || (filter === 'enabled' ? enabled : MG.ACTIONS[action].group === MG.ACTIONS[filter].group);
function filterGestures() {
  const words = searchWords();
  const filter = $('#filter').value;
  $$('#gestures tbody tr').forEach((tr, i) => {
    const item = settings.gestures[i];
    const text = plain([actionLabel('gestures', item), MG.arrows(item.dirs), dirNames(item.dirs), dirNames(item.dirs, ''), ...item.sites].join(' '));
    const fix = tr.matches('.dup, :has([aria-invalid=true])') ? 'fix' : '';
    tr.dataset.found = inFilter(filter, item.action, item.enabled) && words.every((word) => text.includes(word)) ? 'match' : fix;
    tr.hidden = !tr.dataset.found;
  });
  tellCount();
}
function showUnassigned() {
  const words = searchWords();
  const filter = $('#filter').value;
  const used = new Set(settings.gestures.map((x) => x.action));
  const free = !words.length && !filter ? [] : Object.entries(MG.ACTIONS).filter(([id, { label }]) =>
    id !== 'none' && !used.has(id) && inFilter(filter, id, false) && words.every((word) => plain(label).includes(word)));
  $('.free').replaceChildren(...free.map(([action, { label }]) => {
    const line = document.createElement('div');
    const name = document.createElement('div');
    name.textContent = label;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = say('方向を決めて追加', 'Set direction and add', '设置方向并添加', 'Definir dirección y añadir', 'Richtung festlegen und hinzufügen', 'Définir la direction et ajouter', 'Definir direção e adicionar');
    button.ariaLabel = `${button.textContent} ${label}`;
    button.addEventListener('keydown', ignoreRepeat);
    button.addEventListener('click', () => add('gestures', action));
    line.append(name, button);
    return line;
  }));
  $('#unassigned').hidden = !free.length;
  return free.length;
}
let countTimer = 0;
function tellCount() {
  const count = (found) => $$(`#gestures tr[data-found=${found}]`).length;
  const [found, toFix, free] = [count('match'), count('fix'), showUnassigned()];
  const all = found || free ? say(`${found}件見つかりました。`, `${found} found.`, `找到${found}项。`, `Encontrados: ${found}.`, `Gefunden: ${found}.`, `Résultats : ${found}.`, `Encontrados: ${found}.`) : say('見つかりません。', 'Not found.', '未找到。', 'Sin resultados.', 'Nichts gefunden.', 'Aucun résultat.', 'Nada encontrado.');
  const rest = toFix ? say(`直す必要がある項目も${toFix}件表示しています。`, ` Also showing ${toFix} that must be fixed.`, `另外显示${toFix}个需要修正的项目。`, ` También se muestran los que hay que corregir: ${toFix}.`, ` Zu korrigierende Einträge werden ebenfalls angezeigt: ${toFix}.`, ` Éléments à corriger également affichés : ${toFix}.`, ` Itens a corrigir também exibidos: ${toFix}.`) : '';
  const unassigned = free ? say(`割り当てていない操作も${free}件あります。`, ` Not assigned yet: ${free}.`, `另有${free}个尚未分配的操作。`, ` Sin asignar: ${free}.`, ` Noch nicht zugewiesen: ${free}.`, ` Pas encore attribuées : ${free}.`, ` Ainda não atribuídas: ${free}.`) : '';
  const text = $('#search').value.trim() || $('#filter').value ? all + unassigned + rest : '';
  $('#search-count').textContent = text;
  // Wait until typing pauses, so screen readers don't read every count. Delaying the visible text would move the table
  // while a button is pressed.
  clearTimeout(countTimer);
  countTimer = setTimeout(() => tell($('#search-told'), text), 500);
}
$('#search').addEventListener('input', filterGestures);
$('#filter').addEventListener('change', filterGestures);

function render() {
  cursorSource = null;
  for (const [kind, sel] of Object.entries(LISTS)) {
    $(`${sel} tbody`).replaceChildren(...listOf(kind).map((item) => row(kind, item)));
  }
  for (const el of $$('[data-path]')) {
    const value = getPath(el.dataset.path);
    if (el.type === 'checkbox') el.checked = value;
    else if (el.id === 'language') languageSelect(el, value);
    else if (el.localName === 'select') actionSelect(el, value, Object.entries(MG.ACTIONS).filter(([id]) => id !== 'openPage'));
    else el.value = value;
  }
  filterSelect($('#filter'));
  $('#blocked').value = settings.blockedSites.join('\n');
  markError($('#blocked'), '');
  renderCursor();
  markDuplicates();
  filterGestures();
}

function replaceSettings(next) {
  const before = settings;
  const storedBefore = stored;
  const tables = Object.values(LISTS).map((sel) => $(`${sel} tbody`)).map((body) => [body, [...body.rows]]);
  const blocked = $('#blocked');
  const { value } = blocked;
  const error = blocked.getAttribute('aria-description');
  settings = next;
  render();
  changed();
  if (!before) return;
  offerUndo(() => {
    settings = before;
    render();
    for (const [body, rows] of tables) body.replaceChildren(...rows);
    blocked.value = value;
    markError(blocked, error);
    filterGestures();
    changedBack(storedBefore);
    $('h1').focus({ preventScroll: true });
  });
}

function useOnly(chosen) {
  const before = settings.gestures;
  const storedBefore = stored;
  const body = $('#gestures tbody');
  const rows = [...body.rows];
  const isChosen = (x) => !x.sites.length && chosen.some((c) => c.dirs === x.dirs && c.action === x.action);
  const next = [...structuredClone(chosen), ...before.filter((x) => !isChosen(x)).map((x) => ({ ...x, enabled: false }))];
  const max = MG.MAX_GESTURES;
  if (next.length > max) {
    status(say(`割り当てが${max}件を超えるため、切り替えられません。使わない割り当てを削除してください。`, `Cannot switch because there would be more than ${max} gestures. Delete gestures you do not use.`, `手势将超过${max}个，无法切换。请删除不使用的手势。`, `No se puede cambiar porque habría más de ${max} gestos. Elimine los que no use.`, `Wechsel nicht möglich, da es mehr als ${max} Gesten wären. Löschen Sie Gesten, die Sie nicht verwenden.`, `Changement impossible, car il y aurait plus de ${max} gestes. Supprimez ceux que vous n’utilisez pas.`, `Não é possível alternar, pois haveria mais de ${max} gestos. Exclua os que você não usa.`), true);
    return;
  }
  settings.gestures = next;
  body.replaceChildren(...settings.gestures.map((item) => row('gestures', item)));
  changed();
  filterGestures();
  offerUndo(() => {
    settings.gestures = before;
    body.replaceChildren(...rows);
    filterGestures();
    changedBack(storedBefore);
    $('h1').focus({ preventScroll: true });
  });
}
$('#use-basic').addEventListener('click', () => useOnly(MG.BASIC));
$('#use-defaults').addEventListener('click', () => useOnly(MG.DEFAULTS.gestures));

function renderCursor() {
  const { image, enabled } = settings.cursor;
  $('#cursor-preview').hidden = !image;
  if (image) $('#cursor-preview').src = image;
  $('[data-path="cursor.enabled"]').checked = enabled;
  $('[data-path="cursor.enabled"]').disabled = !image;
}

function clashNote(kind, item, dirs) {
  const others = clashes(kind, item, dirs).map((x) => {
    const [site, ...more] = x.sites ?? [];
    if (!site) return actionName(kind, x);
    const sites = site + (more.length ? say(` ほか${more.length}件`, ` and ${more.length} more`, `等另外${more.length}个`, ` y ${more.length} más`, ` und ${more.length} weitere`, ` et ${more.length} de plus`, ` e mais ${more.length}`) : '');
    return actionName(kind, x) + say(`(${sites})`, ` (${sites})`, `（${sites}）`, ` (${sites})`, ` (${sites})`, ` (${sites})`, ` (${sites})`);
  });
  return others.length ? say(`この方向は、${others.join('')}で使っています。`, `This direction is already used by ${others.join(' and ')}.`, `此方向已用于${others.join('、')}。`, `Esta dirección ya se usa en: ${others.join(', ')}.`, `Diese Richtung wird bereits verwendet für: ${others.join(', ')}.`, `Cette direction est déjà utilisée par : ${others.join(', ')}.`, `Esta direção já é usada em: ${others.join(', ')}.`) : '';
}

function edit(kind, item, adding = false) {
  const chooseAction = say('操作を選んでください', 'Choose an action', '请选择操作', 'Elija una acción', 'Wählen Sie eine Aktion aus', 'Choisissez une action', 'Escolha uma ação');
  const setDirection = say('方向を決めてください', 'Set a direction', '请设置方向', 'Defina una dirección', 'Legen Sie eine Richtung fest', 'Définissez une direction', 'Defina uma direção');
  const dialog = $('#editor');
  const pad = $('#pad');
  const action = $('#action');
  const firstDir = $('[data-dir]', dialog);
  const name = adding ? '' : actionName(kind, item);
  $('#editor-title').textContent = adding
    ? $(`[data-add="${kind}"]`).textContent
    : say(`${name}の方向を決める`, `Set the direction for ${name}`, `设置${name}的方向`, `Definir la dirección de ${name}`, `Richtung für ${name} festlegen`, `Définir la direction de ${name}`, `Definir a direção de ${name}`);
  $('#action-field').hidden = !adding;
  kindActions(action, kind, item.action);
  action.prepend(Object.assign(new Option(chooseAction, ''), { disabled: true }));
  action.value = item.action;
  let { dirs } = item;
  let rec = null;
  let checked = false;
  const show = () => {
    $('#dir-out').textContent = MG.arrows(dirs);
    const missing = checked ? [!action.value && chooseAction, !dirs && setDirection].filter(Boolean) : [];
    tell($('#dir-note'), missing.join('\n') || clashNote(kind, item, dirs));
    action.ariaInvalid = checked && !action.value ? 'true' : null;
  };
  const ac = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: ac.signal });

  on(action, 'change', show);
  on($('form', dialog), 'submit', (e) => {
    if (action.value && dirs) return;
    e.preventDefault();
    checked = true;
    show();
    (action.value ? firstDir : action).focus();
  });
  for (const b of $$('[data-dir]', dialog)) {
    on(b, 'click', () => {
      if (dirs.length < 8 && !dirs.endsWith(b.dataset.dir)) dirs += b.dataset.dir;
      show();
    });
  }
  on($('#dir-clear'), 'click', () => { dirs = ''; show(); });
  on(pad, 'pointerdown', (e) => {
    pad.setPointerCapture(e.pointerId);
    rec = new MG.Recognizer(e.clientX, e.clientY, settings.minLength);
  });
  on(pad, 'pointermove', (e) => {
    if (!rec) return;
    rec.add(e.clientX, e.clientY);
    if (rec.dirs) dirs = rec.dirs.slice(0, 8);
    show();
  });
  on(pad, 'pointerup', () => { rec = null; });
  on(pad, 'contextmenu', (e) => e.preventDefault());

  show();
  dialog.returnValue = 'cancel';
  dialog.showModal();
  (action.value ? firstDir : action).focus();
  return new Promise((resolve) => {
    on(dialog, 'close', () => {
      ac.abort();
      action.ariaInvalid = null; // An error on the page stops saving.
      resolve(dialog.returnValue === 'ok' ? { dirs, action: action.value } : null);
    });
  });
}

$('#editor').addEventListener('keydown', ignoreRepeat);
// Not a submit button: a select that submits the form on Enter would press the first one.
$('#editor [value=cancel]').addEventListener('click', () => $('#editor').close());

async function add(kind, action = '') {
  const item = { enabled: true, dirs: '', action, ...(kind === 'gestures' && { sites: [] }) };
  const chosen = await edit(kind, item, true);
  if (!chosen) return;
  Object.assign(item, chosen);
  listOf(kind).push(item);
  const tr = row(kind, item);
  $(`${LISTS[kind]} tbody`).append(tr);
  if (kind === 'gestures') {
    $('#search').value = '';
    $('#filter').value = '';
    filterGestures();
  }
  tr.scrollIntoView({ block: 'nearest' });
  ($('[aria-invalid=true]', tr) ?? $('.dirs', tr)).focus();
  changed();
}
for (const b of $$('[data-add]')) {
  const kind = b.dataset.add;
  b.addEventListener('keydown', ignoreRepeat);
  b.addEventListener('click', () => add(kind));
}

for (const el of $$('[data-path]')) {
  el.addEventListener('change', () => {
    if (el.type === 'checkbox') {
      setPath(el.dataset.path, el.checked);
    } else if (el.type === 'number') {
      if (!el.value || !el.checkValidity()) {
        el.value = getPath(el.dataset.path);
        status(el.step
          ? say(`${el.min}から${el.max}までの数値を、${el.step}刻みで入れてください。`, `Enter a number from ${el.min} to ${el.max}, in steps of ${el.step}.`, `请输入${el.min}到${el.max}之间的数值，步长为${el.step}。`, `Introduzca un número entre ${el.min} y ${el.max}, en pasos de ${el.step}.`, `Geben Sie eine Zahl von ${el.min} bis ${el.max} in Schritten von ${el.step} ein.`, `Saisissez un nombre de ${el.min} à ${el.max}, par pas de ${el.step}.`, `Digite um número de ${el.min} a ${el.max}, em passos de ${el.step}.`)
          : say(`${el.min}から${el.max}までの整数を入れてください。`, `Enter a whole number from ${el.min} to ${el.max}.`, `请输入${el.min}到${el.max}之间的整数。`, `Introduzca un número entero entre ${el.min} y ${el.max}.`, `Geben Sie eine ganze Zahl von ${el.min} bis ${el.max} ein.`, `Saisissez un nombre entier de ${el.min} à ${el.max}.`, `Digite um número inteiro de ${el.min} a ${el.max}.`), true);
        return;
      }
      setPath(el.dataset.path, el.valueAsNumber);
    } else {
      setPath(el.dataset.path, el.value);
    }
    changed();
  });
}

$('#blocked').addEventListener('change', () => {
  const lines = $('#blocked').value.split('\n').map((s) => s.trim()).filter(Boolean);
  const bad = lines.find((s) => !MG.normalizeSite(s));
  if (bad) {
    invalid($('#blocked'), say(`「${bad}」を読み取れません。example.comのように書いてください。`, `Could not read “${bad}”. Enter it in the form example.com.`, `无法识别${quote(bad)}。请按example.com的格式填写。`, `No se pudo leer ${quote(bad)}. Escríbalo con el formato example.com.`, `${quote(bad)} konnte nicht gelesen werden. Geben Sie die Website in der Form example.com ein.`, `Impossible de lire ${quote(bad)}. Saisissez-le sous la forme example.com.`, `Não foi possível ler ${quote(bad)}. Digite-o no formato example.com.`));
    return;
  }
  markError($('#blocked'), '');
  settings.blockedSites = [...new Set(lines.map(MG.normalizeSite))];
  $('#blocked').value = settings.blockedSites.join('\n');
  changed();
});

function drawCursor(source, width, height) {
  const size = $('#cursor-size');
  if (!size.value || !size.checkValidity()) {
    status(say(`大きさには、${size.min}から${size.max}までの整数を入れてください。`, `Enter a whole number from ${size.min} to ${size.max} for the size.`, `大小请输入${size.min}到${size.max}之间的整数。`, `Introduzca para el tamaño un número entero entre ${size.min} y ${size.max}.`, `Geben Sie als Größe eine ganze Zahl von ${size.min} bis ${size.max} ein.`, `Saisissez pour la taille un nombre entier de ${size.min} à ${size.max}.`, `Digite para o tamanho um número inteiro de ${size.min} a ${size.max}.`), true);
    return;
  }
  const scale = size.valueAsNumber / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  settings.cursor = { enabled: settings.cursor.enabled, image: canvas.toDataURL('image/png') };
  renderCursor();
  changed();
}

$('#cursor-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    cursorSource = await createImageBitmap(file);
  } catch {
    status(say('この画像は使えません。', 'This image cannot be used.', '无法使用此图片。', 'No se puede usar esta imagen.', 'Dieses Bild kann nicht verwendet werden.', 'Cette image ne peut pas être utilisée.', 'Não é possível usar esta imagem.'), true);
    return;
  }
  settings.cursor.enabled = true;
  drawCursor(cursorSource, cursorSource.width, cursorSource.height);
});

$('#cursor-preview').addEventListener('load', (e) => {
  $('#cursor-size').value = Math.max(e.target.naturalWidth, e.target.naturalHeight);
});

$('#cursor-size').addEventListener('change', () => {
  const img = $('#cursor-preview');
  if (cursorSource) drawCursor(cursorSource, cursorSource.width, cursorSource.height);
  else if (settings.cursor.image) drawCursor(img, img.naturalWidth, img.naturalHeight);
});

$('#export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(MG.sanitize(settings), null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'jmouse-gesture-settings.json' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
});

$('#import').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let raw;
  try {
    raw = JSON.parse(await file.text());
    if (!raw || raw.version !== 1 || !Array.isArray(raw.gestures)) throw new Error();
  } catch {
    status(say('この拡張機能の設定ファイルではありません。', 'This is not a settings file for this extension.', '这不是此扩展程序的设置文件。', 'Este no es un archivo de configuración de esta extensión.', 'Dies ist keine Einstellungsdatei dieser Erweiterung.', 'Ce n’est pas un fichier de paramètres de cette extension.', 'Este não é um arquivo de configurações desta extensão.'), true);
    return;
  }
  replaceSettings(MG.sanitize(raw));
});

$('#reset').addEventListener('keydown', ignoreRepeat);
$('#reset').addEventListener('click', () => {
  $('#reset-dialog').returnValue = '';
  $('#reset-dialog').showModal();
});
$('#reset-dialog').addEventListener('close', () => {
  if ($('#reset-dialog').returnValue !== 'ok') return;
  replaceSettings(structuredClone(MG.DEFAULTS));
});

(async () => {
  try {
    settings = await request({ type: 'getSettings' });
    stored = structuredClone(settings);
  } catch (error) {
    translatePage();
    status(say('設定を読み込めませんでした: ', 'Could not load settings: ', '无法加载设置：', 'No se pudo cargar la configuración: ', 'Einstellungen konnten nicht geladen werden: ', 'Impossible de charger les paramètres : ', 'Não foi possível carregar as configurações: ') + error.message, true);
    return;
  }
  MG.useLanguage(settings.language);
  translatePage();
  render();
})();
