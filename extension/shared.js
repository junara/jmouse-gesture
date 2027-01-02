const MG = (() => {
  'use strict';

  // Traditional Chinese gets English, because only Simplified Chinese texts exist.
  const LANGS = { ja: /^ja\b/i, en: /^en\b/i, 'zh-CN': /^zh\b(?!.*-(?:hant|tw|hk|mo)\b)/i, es: /^es\b/i, de: /^de\b/i, fr: /^fr\b/i, 'pt-BR': /^pt\b/i };
  const ofChrome = () => Object.keys(LANGS).find((l) => LANGS[l].test(navigator.language)) ?? 'en';
  let lang = ofChrome();
  // One text per language, in the order of LANGS.
  const say = (...texts) => texts[Object.keys(LANGS).indexOf(lang)];
  const quote = (text) => say(`「${text}」`, `“${text}”`, `“${text}”`, `“${text}”`, `„${text}“`, `«\u00a0${text}\u00a0»`, `“${text}”`);

  const actionTexts = () => {
    const OTHER = say('その他', 'Other', '其他', 'Otros', 'Sonstiges', 'Autres', 'Outros');
    const NAVIGATION = say('移動', 'Navigation', '导航', 'Navegación', 'Navigation', 'Navigation', 'Navegação');
    const LOADING = say('読み込み', 'Loading', '加载', 'Carga', 'Laden', 'Chargement', 'Carregamento');
    const SCROLLING = say('スクロール', 'Scrolling', '滚动', 'Desplazamiento', 'Scrollen', 'Défilement', 'Rolagem');
    const TABS = say('タブ', 'Tabs', '标签页', 'Pestañas', 'Tabs', 'Onglets', 'Guias');
    const WINDOWS = say('ウィンドウ', 'Windows', '窗口', 'Ventanas', 'Fenster', 'Fenêtres', 'Janelas');
    const VIEW = say('表示', 'View', '显示', 'Vista', 'Ansicht', 'Affichage', 'Exibição');
    const COPY = say('コピー', 'Copy', '复制', 'Copiar', 'Kopieren', 'Copie', 'Copiar');
    const CHROME_PAGES = say('Chromeのページ', 'Chrome pages', 'Chrome页面', 'Páginas de Chrome', 'Chrome-Seiten', 'Pages de Chrome', 'Páginas do Chrome');

    // where: tab = background.js / scroll = frame where the gesture started / top = top-level page / copy = clipboard /
    // video = frame where the gesture started, or the top-level page if that frame has no video / page = the gesture's own url
    const ACTIONS = {
      none: { label: say('何もしない', 'Do nothing', '不执行任何操作', 'No hacer nada', 'Nichts tun', 'Ne rien faire', 'Não fazer nada'), group: OTHER, where: 'none' },
      back: { label: say('戻る', 'Back', '后退', 'Atrás', 'Zurück', 'Page précédente', 'Voltar'), group: NAVIGATION, where: 'tab' },
      forward: { label: say('進む', 'Forward', '前进', 'Adelante', 'Vorwärts', 'Page suivante', 'Avançar'), group: NAVIGATION, where: 'tab' },
      parentUrl: { label: say('URLの1つ上の階層へ', 'Go up one level in the URL', '前往网址的上一级', 'Subir un nivel en la URL', 'Eine URL-Ebene nach oben', 'Remonter d’un niveau dans l’URL', 'Subir um nível na URL'), group: NAVIGATION, where: 'top' },
      prevChapter: { label: say('前の章へ', 'Previous chapter', '上一章', 'Capítulo anterior', 'Vorheriges Kapitel', 'Chapitre précédent', 'Capítulo anterior'), group: NAVIGATION, where: 'top' },
      nextChapter: { label: say('次の章へ', 'Next chapter', '下一章', 'Capítulo siguiente', 'Nächstes Kapitel', 'Chapitre suivant', 'Próximo capítulo'), group: NAVIGATION, where: 'top' },
      openPage: { label: say('登録したページを開く', 'Open a saved page', '打开指定网页', 'Abrir una página guardada', 'Gespeicherte Seite öffnen', 'Ouvrir une page enregistrée', 'Abrir uma página salva'), group: NAVIGATION, where: 'page' },
      reload: { label: say('再読み込み', 'Reload', '重新加载', 'Volver a cargar', 'Neu laden', 'Actualiser', 'Recarregar'), group: LOADING, where: 'tab' },
      reloadHard: { label: say('キャッシュを使わず再読み込み', 'Reload without cache', '忽略缓存重新加载', 'Volver a cargar sin caché', 'Ohne Cache neu laden', 'Actualiser sans le cache', 'Recarregar sem cache'), group: LOADING, where: 'tab' },
      reloadAll: { label: say('全タブを再読み込み', 'Reload all tabs', '重新加载所有标签页', 'Volver a cargar todas las pestañas', 'Alle Tabs neu laden', 'Actualiser tous les onglets', 'Recarregar todas as guias'), group: LOADING, where: 'tab' },
      stop: { label: say('読み込みを停止', 'Stop loading', '停止加载', 'Detener la carga', 'Laden abbrechen', 'Arrêter le chargement', 'Parar o carregamento'), group: LOADING, where: 'top' },
      scrollUp: { label: say('上へスクロール', 'Scroll up', '向上滚动', 'Desplazar hacia arriba', 'Nach oben scrollen', 'Défiler vers le haut', 'Rolar para cima'), group: SCROLLING, where: 'scroll' },
      scrollDown: { label: say('下へスクロール', 'Scroll down', '向下滚动', 'Desplazar hacia abajo', 'Nach unten scrollen', 'Défiler vers le bas', 'Rolar para baixo'), group: SCROLLING, where: 'scroll' },
      scrollLeft: { label: say('左へスクロール', 'Scroll left', '向左滚动', 'Desplazar a la izquierda', 'Nach links scrollen', 'Défiler vers la gauche', 'Rolar para a esquerda'), group: SCROLLING, where: 'scroll' },
      scrollRight: { label: say('右へスクロール', 'Scroll right', '向右滚动', 'Desplazar a la derecha', 'Nach rechts scrollen', 'Défiler vers la droite', 'Rolar para a direita'), group: SCROLLING, where: 'scroll' },
      scrollTop: { label: say('最上部へ', 'Go to top', '转到顶部', 'Ir al principio', 'Zum Seitenanfang', 'Aller tout en haut', 'Ir para o início'), group: SCROLLING, where: 'scroll' },
      scrollBottom: { label: say('最下部へ', 'Go to bottom', '转到底部', 'Ir al final', 'Zum Seitenende', 'Aller tout en bas', 'Ir para o fim'), group: SCROLLING, where: 'scroll' },
      scrollReturn: { label: say('移動前の位置へ戻る', 'Return to the previous position', '返回之前的位置', 'Volver a la posición anterior', 'Zur vorherigen Position zurück', 'Revenir à la position précédente', 'Voltar à posição anterior'), group: SCROLLING, where: 'scroll' },
      newTab: { label: say('新しいタブ', 'New tab', '新标签页', 'Nueva pestaña', 'Neuer Tab', 'Nouvel onglet', 'Nova guia'), group: TABS, where: 'tab' },
      closeTab: { label: say('タブを閉じる', 'Close tab', '关闭标签页', 'Cerrar pestaña', 'Tab schließen', 'Fermer l’onglet', 'Fechar guia'), group: TABS, where: 'tab' },
      closeLeft: { label: say('左側のタブをすべて閉じる', 'Close all tabs to the left', '关闭左侧所有标签页', 'Cerrar pestañas a la izquierda', 'Alle Tabs links schließen', 'Fermer les onglets à gauche', 'Fechar guias à esquerda'), group: TABS, where: 'tab', closesMany: true },
      closeRight: { label: say('右側のタブをすべて閉じる', 'Close all tabs to the right', '关闭右侧所有标签页', 'Cerrar pestañas a la derecha', 'Alle Tabs rechts schließen', 'Fermer les onglets à droite', 'Fechar guias à direita'), group: TABS, where: 'tab', closesMany: true },
      closeOthers: { label: say('他のタブを閉じる', 'Close other tabs', '关闭其他标签页', 'Cerrar las demás pestañas', 'Andere Tabs schließen', 'Fermer les autres onglets', 'Fechar outras guias'), group: TABS, where: 'tab', closesMany: true },
      leftTab: { label: say('左のタブ', 'Tab to the left', '左侧标签页', 'Pestaña de la izquierda', 'Tab links', 'Onglet de gauche', 'Guia à esquerda'), group: TABS, where: 'tab' },
      rightTab: { label: say('右のタブ', 'Tab to the right', '右侧标签页', 'Pestaña de la derecha', 'Tab rechts', 'Onglet de droite', 'Guia à direita'), group: TABS, where: 'tab' },
      recentTab: { label: say('直前に見ていたタブ', 'Previously viewed tab', '上次查看的标签页', 'Última pestaña vista', 'Zuletzt angesehener Tab', 'Dernier onglet consulté', 'Última guia vista'), group: TABS, where: 'tab' },
      firstTab: { label: say('最初のタブ', 'First tab', '第一个标签页', 'Primera pestaña', 'Erster Tab', 'Premier onglet', 'Primeira guia'), group: TABS, where: 'tab' },
      lastTab: { label: say('最後のタブ', 'Last tab', '最后一个标签页', 'Última pestaña', 'Letzter Tab', 'Dernier onglet', 'Última guia'), group: TABS, where: 'tab' },
      pinTab: { label: say('タブを固定・解除', 'Pin or unpin tab', '固定或取消固定标签页', 'Fijar o soltar pestaña', 'Tab anpinnen oder lösen', 'Épingler ou détacher l’onglet', 'Fixar ou soltar guia'), group: TABS, where: 'tab' },
      muteTab: { label: say('タブをミュート・解除', 'Mute or unmute tab', '将标签页静音或取消静音', 'Silenciar o activar el sonido de la pestaña', 'Tab stummschalten oder Ton einschalten', 'Couper ou réactiver le son de l’onglet', 'Ativar ou desativar o som da guia'), group: TABS, where: 'tab' },
      audibleTab: { label: say('音が出ているタブ', 'Tab playing sound', '正在播放声音的标签页', 'Pestaña con sonido', 'Tab mit Tonwiedergabe', 'Onglet qui émet du son', 'Guia reproduzindo som'), group: TABS, where: 'tab' },
      duplicateTab: { label: say('タブを複製', 'Duplicate tab', '复制标签页', 'Duplicar pestaña', 'Tab duplizieren', 'Dupliquer l’onglet', 'Duplicar guia'), group: TABS, where: 'tab' },
      groupTab: { label: say('タブをグループに入れる・外す', 'Group or ungroup tab', '将标签页加入或移出分组', 'Agrupar o desagrupar pestaña', 'Tab gruppieren oder Gruppierung aufheben', 'Grouper ou dégrouper l’onglet', 'Agrupar ou desagrupar guia'), group: TABS, where: 'tab' },
      newWindow: { label: say('新しいウィンドウ', 'New window', '新窗口', 'Nueva ventana', 'Neues Fenster', 'Nouvelle fenêtre', 'Nova janela'), group: WINDOWS, where: 'tab' },
      incognito: { label: say('シークレットウィンドウ', 'Incognito window', '无痕窗口', 'Ventana de incógnito', 'Inkognitofenster', 'Fenêtre de navigation privée', 'Janela anônima'), group: WINDOWS, where: 'tab' },
      closeWindow: { label: say('ウィンドウを閉じる', 'Close window', '关闭窗口', 'Cerrar ventana', 'Fenster schließen', 'Fermer la fenêtre', 'Fechar janela'), group: WINDOWS, where: 'tab', closesMany: true },
      closeAllWindows: { label: say('全ウィンドウを閉じる', 'Close all windows', '关闭所有窗口', 'Cerrar todas las ventanas', 'Alle Fenster schließen', 'Fermer toutes les fenêtres', 'Fechar todas as janelas'), group: WINDOWS, where: 'tab', closesMany: true },
      minimize: { label: say('最小化', 'Minimize', '最小化', 'Minimizar', 'Minimieren', 'Réduire', 'Minimizar'), group: WINDOWS, where: 'tab' },
      maximize: { label: say('最大化・元に戻す', 'Maximize or restore', '最大化或还原', 'Maximizar o restaurar', 'Maximieren oder wiederherstellen', 'Agrandir ou restaurer', 'Maximizar ou restaurar'), group: WINDOWS, where: 'tab' },
      fullscreen: { label: say('全画面・元に戻す', 'Full screen or restore', '全屏或还原', 'Pantalla completa o restaurar', 'Vollbild oder wiederherstellen', 'Plein écran ou restaurer', 'Tela cheia ou restaurar'), group: WINDOWS, where: 'tab' },
      detachTab: { label: say('タブを別ウィンドウに分離', 'Move tab to a new window', '将标签页移至新窗口', 'Mover pestaña a una ventana nueva', 'Tab in neues Fenster verschieben', 'Déplacer l’onglet vers une nouvelle fenêtre', 'Mover guia para uma nova janela'), group: WINDOWS, where: 'tab' },
      mergeWindows: { label: say('全ウィンドウのタブを結合', 'Merge tabs from all windows', '合并所有窗口的标签页', 'Reunir todas las pestañas', 'Alle Tabs zusammenführen', 'Regrouper tous les onglets', 'Reunir todas as guias'), group: WINDOWS, where: 'tab' },
      zoomIn: { label: say('ズームイン', 'Zoom in', '放大', 'Acercar', 'Vergrößern', 'Zoom avant', 'Aumentar zoom'), group: VIEW, where: 'tab' },
      zoomOut: { label: say('ズームアウト', 'Zoom out', '缩小', 'Alejar', 'Verkleinern', 'Zoom arrière', 'Diminuir zoom'), group: VIEW, where: 'tab' },
      zoomReset: { label: say('ズームを元に戻す', 'Reset zoom', '重置缩放', 'Restablecer zoom', 'Zoom zurücksetzen', 'Réinitialiser le zoom', 'Redefinir zoom'), group: VIEW, where: 'tab' },
      pip: { label: say('動画を小窓で再生・戻す', 'Picture-in-picture on or off', '开启或关闭画中画', 'Activar o desactivar imagen en imagen', 'Bild-in-Bild ein- oder ausschalten', 'Activer ou quitter le mode PIP', 'Ativar ou desativar picture-in-picture'), group: VIEW, where: 'video' },
      viewSource: { label: say('ページのソースを表示', 'View page source', '查看网页源代码', 'Ver código fuente de la página', 'Seitenquelltext anzeigen', 'Afficher le code source de la page', 'Ver código-fonte da página'), group: VIEW, where: 'tab' },
      copyUrl: { label: say('URLをコピー', 'Copy URL', '复制网址', 'Copiar URL', 'URL kopieren', 'Copier l’URL', 'Copiar URL'), group: COPY, where: 'copy' },
      copyTitle: { label: say('タイトルをコピー', 'Copy title', '复制标题', 'Copiar título', 'Titel kopieren', 'Copier le titre', 'Copiar título'), group: COPY, where: 'copy' },
      copyLink: { label: say('リンクとしてコピー', 'Copy as a link', '复制为链接', 'Copiar como enlace', 'Als Link kopieren', 'Copier sous forme de lien', 'Copiar como link'), group: COPY, where: 'copy' },
      openSettings: { label: say('Chromeの設定', 'Chrome settings', 'Chrome设置', 'Configuración de Chrome', 'Chrome-Einstellungen', 'Paramètres de Chrome', 'Configurações do Chrome'), group: CHROME_PAGES, where: 'tab' },
      openHistory: { label: say('履歴', 'History', '历史记录', 'Historial', 'Verlauf', 'Historique', 'Histórico'), group: CHROME_PAGES, where: 'tab' },
      openDownloads: { label: say('ダウンロード', 'Downloads', '下载内容', 'Descargas', 'Downloads', 'Téléchargements', 'Downloads'), group: CHROME_PAGES, where: 'tab' },
    };

    const DRAG_ACTIONS = {
      text: {
        copyText: say('文字をコピー', 'Copy the text', '复制文字', 'Copiar el texto', 'Text kopieren', 'Copier le texte', 'Copiar o texto'),
        copyQuote: say('文字を出典つきでコピー', 'Copy the text with its source', '复制文字并附上出处', 'Copiar el texto con su fuente', 'Text mit Quelle kopieren', 'Copier le texte avec sa source', 'Copiar o texto com a fonte'),
      },
      link: {
        openFront: say('新しいタブで開いて切り替える', 'Open in a new tab and switch to it', '在新标签页中打开并切换', 'Abrir en una pestaña nueva y cambiar a ella', 'In neuem Tab öffnen und dorthin wechseln', 'Ouvrir dans un nouvel onglet et y accéder', 'Abrir em uma nova guia e ir para ela'),
        openBack: say('新しいタブを背面で開く', 'Open in a background tab', '在后台标签页中打开', 'Abrir en una pestaña en segundo plano', 'In einem Hintergrundtab öffnen', 'Ouvrir dans un onglet en arrière-plan', 'Abrir em uma guia em segundo plano'),
        copyText: say('リンクの文字をコピー', 'Copy the link text', '复制链接文字', 'Copiar el texto del enlace', 'Linktext kopieren', 'Copier le texte du lien', 'Copiar o texto do link'),
        copyUrl: say('リンクのURLをコピー', 'Copy the link URL', '复制链接网址', 'Copiar la URL del enlace', 'Link-URL kopieren', 'Copier l’URL du lien', 'Copiar a URL do link'),
      },
      image: {
        openFront: say('新しいタブで開いて切り替える', 'Open in a new tab and switch to it', '在新标签页中打开并切换', 'Abrir en una pestaña nueva y cambiar a ella', 'In neuem Tab öffnen und dorthin wechseln', 'Ouvrir dans un nouvel onglet et y accéder', 'Abrir em uma nova guia e ir para ela'),
        openBack: say('新しいタブを背面で開く', 'Open in a background tab', '在后台标签页中打开', 'Abrir en una pestaña en segundo plano', 'In einem Hintergrundtab öffnen', 'Ouvrir dans un onglet en arrière-plan', 'Abrir em uma guia em segundo plano'),
        copyUrl: say('画像のURLをコピー', 'Copy the image URL', '复制图片网址', 'Copiar la URL de la imagen', 'Bild-URL kopieren', 'Copier l’URL de l’image', 'Copiar a URL da imagem'),
      },
    };

    return { ACTIONS, DRAG_ACTIONS };
  };
  let { ACTIONS, DRAG_ACTIONS } = actionTexts();

  const g = (dirs, action) => ({ enabled: true, dirs, action, sites: [] });
  const d = (dirs, action) => ({ enabled: true, dirs, action });

  const DEFAULTS = {
    version: 1,
    language: 'auto',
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

  const MAX_GESTURES = 300;
  const BASIC_DIRS = ['L', 'R', 'U', 'D', 'UD', 'DR', 'DL', 'LU', 'RU', 'LDR'];
  const BASIC = DEFAULTS.gestures.filter((x) => BASIC_DIRS.includes(x.dirs));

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

  function pageUrl(text) {
    const s = typeof text === 'string' ? text.trim() : '';
    // mailto: and the like would otherwise become a user name. In localhost:3000, a digit follows the colon.
    if (!s || /^[a-z][a-z0-9+.-]*:(?!\/\/|\d)/i.test(s)) return '';
    try {
      const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s);
      return /^https?:$/.test(url.protocol) && !url.host.includes('%') && url.href.length <= 2000 ? url.href : ''; // Chrome turns a space in the host into %20.
    } catch {
      return '';
    }
  }

  function gestureLabel({ action, url }) {
    const { label } = ACTIONS[action];
    if (action !== 'openPage' || !url) return label;
    const { host, pathname } = new URL(url);
    let page = host + pathname.replace(/\/$/, '');
    try { page = decodeURI(page); } catch {}
    if (page.length > 40) page = page.slice(0, 39) + '…';
    return label + say(`(${page})`, ` (${page})`, `（${page}）`, ` (${page})`, ` (${page})`, ` (${page})`, ` (${page})`);
  }

  const siteMatches = (host, sites) => sites.some((s) => host === s || host.endsWith('.' + s));

  const validDirs = (v) => typeof v === 'string' && /^[LRUD]{1,8}$/.test(v) && !/(.)\1/.test(v);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const bool = (v, def) => (typeof v === 'boolean' ? v : def);
  const num = (v, min, max, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  const act = (v, def) => (typeof v === 'string' && Object.hasOwn(ACTIONS, v) ? v : def);
  // A wheel or button combination has no place for a url.
  const comboAct = (v, def) => (v === 'openPage' ? def : act(v, def));
  const siteList = (v) => (Array.isArray(v) ? [...new Set(v.slice(0, 500).map(normalizeSite).filter(Boolean))] : []);

  function sanitize(raw) {
    const r = obj(raw);
    const D = DEFAULTS;
    const out = structuredClone(D);
    if (typeof r.language === 'string' && Object.hasOwn(LANGS, r.language)) out.language = r.language;

    if (Array.isArray(r.gestures)) {
      out.gestures = r.gestures.slice(0, MAX_GESTURES).map(obj)
        .filter((x) => validDirs(x.dirs) && act(x.action, null))
        .map((x) => ({ enabled: bool(x.enabled, true), dirs: x.dirs, action: x.action, sites: siteList(x.sites), limited: Array.isArray(x.sites) && x.sites.length > 0, url: x.action === 'openPage' ? pageUrl(x.url) : null }))
        // If none of the sites is readable, drop the gesture instead of widening it to all sites.
        .filter((x) => (!x.limited || x.sites.length) && x.url !== '')
        .map(({ enabled, dirs, action, sites, url }) => ({ enabled, dirs, action, sites, ...(url && { url }) }));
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
        up: comboAct(w.up, D.wheel[side].up),
        down: comboAct(w.down, D.wheel[side].down),
      };
      out.rocker[side] = { enabled: bool(k.enabled, D.rocker[side].enabled), action: comboAct(k.action, D.rocker[side].action) };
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

  function useLanguage(choice) {
    const next = choice === 'auto' ? ofChrome() : choice;
    if (next === lang) return false;
    lang = next;
    ({ ACTIONS, DRAG_ACTIONS } = actionTexts());
    return true;
  }

  return {
    get lang() { return lang; },
    get ACTIONS() { return ACTIONS; },
    get DRAG_ACTIONS() { return DRAG_ACTIONS; },
    useLanguage, say, quote, DEFAULTS, BASIC, MAX_GESTURES, sanitize, normalizeSite, pageUrl, gestureLabel, siteMatches, duplicateGestures, findGesture, nextGestures, Recognizer, arrows,
  };
})();
