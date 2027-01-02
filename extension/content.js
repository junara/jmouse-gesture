(() => {
  'use strict';

  const { say } = MG;

  const isTop = window === window.top;
  const host = (() => {
    try {
      const origins = location.ancestorOrigins;
      // Windows opened as about:blank have no hostname but take the origin of the page that opened them.
      if (isTop || !origins.length) return location.hostname || new URL(origin).hostname;
      return new URL(origins[origins.length - 1]).hostname;
    } catch {
      return '';
    }
  })();

  let settings = null;
  let active = false;
  let cursorSheet = null;

  let dead = false;
  async function send(msg) {
    if (dead) return { ok: false };
    try {
      return (await chrome.runtime.sendMessage(msg)) ?? { ok: false };
    } catch (error) {
      // After an update or removal, this old script keeps running in open pages.
      if (!chrome.runtime?.id) teardown();
      return { ok: false, error: String(error) };
    }
  }

  function apply(next) {
    settings = next;
    MG.useLanguage(next.language);
    active = !MG.siteMatches(host, next.blockedSites);
    if (!active) cancelAll();
    applyCursor();
    updateSmoothScroll();
  }

  async function load() {
    const res = await send({ type: 'getSettings' });
    if (res.ok) apply(res.value);
  }

  function applyCursor() {
    const on = active && settings.cursor.enabled;
    if (!on && !cursorSheet) return;
    if (!cursorSheet) {
      cursorSheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, cursorSheet];
    }
    cursorSheet.replaceSync(on ? `html { cursor: url("${settings.cursor.image}") 0 0, auto !important; }` : '');
  }

  const CJK = { ja: '"Hiragino Sans","Yu Gothic UI",Meiryo,"Noto Sans CJK JP",', 'zh-CN': '"PingFang SC","Microsoft YaHei UI","Noto Sans CJK SC",' };
  const ROW = 26;
  const overlay = {
    box: null, canvas: null, list: null, listed: '', text: null, timer: 0, final: false,
    open() {
      clearTimeout(this.timer);
      if (this.box?.isConnected) return true;
      if (!(document.documentElement instanceof HTMLElement)) return false;
      this.box = document.createElement('div');
      const font = (CJK[MG.lang] ?? '') + 'system-ui,sans-serif';
      this.box.lang = MG.lang; // Keeps Japanese and Chinese glyph shapes on pages in other languages.
      this.box.style.cssText = 'all:initial;direction:ltr;position:fixed;inset:0;width:100vw;height:100vh;border:0;margin:0;padding:0;background:transparent;pointer-events:none;overflow:hidden;z-index:2147483647';
      const root = this.box.attachShadow({ mode: 'closed' });
      this.canvas = document.createElement('canvas');
      this.canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
      this.list = document.createElement('div');
      this.list.style.cssText = `position:absolute;left:0;right:0;width:fit-content;margin:auto;box-sizing:border-box;max-width:calc(100% - 16px);padding:10px 18px;border-radius:8px;background:rgba(20,24,32,.95);box-shadow:0 0 0 1px rgba(255,255,255,.3);outline:1px solid transparent;color:#fff;font:400 14px/${ROW}px ${font};column-gap:24px;display:none`;
      this.listed = '';
      this.text = document.createElement('div');
      this.text.style.cssText = `position:absolute;left:50%;bottom:12%;transform:translateX(-50%);max-width:80%;padding:10px 18px;border-radius:8px;background:rgba(20,24,32,.86);outline:1px solid transparent;color:#fff;font:600 16px/1.5 ${font};text-align:center;display:none`;
      root.append(this.canvas, this.list, this.text);
      document.documentElement.append(this.box);
      try {
        this.box.popover = 'manual';
        this.box.showPopover();
      } catch {}
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = innerWidth * dpr;
      this.canvas.height = innerHeight * dpr;
      this.canvas.getContext('2d').scale(dpr, dpr);
      return true;
    },
    draw(points) {
      if (!settings.ui.trail || !this.open()) return;
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.strokeStyle = settings.ui.color;
      ctx.lineWidth = settings.ui.width;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    },
    label(text, warn = false) {
      if (!settings.ui.label || !this.open()) return;
      this.text.style.background = warn ? '#b3261e' : 'rgba(20,24,32,.86)';
      this.text.textContent = text;
      this.text.style.display = text ? 'block' : 'none';
    },
    guide(dirs, next) {
      if (!next.length) {
        if (this.list) this.list.style.display = 'none';
        this.listed = '';
        return;
      }
      if (!this.open() || this.listed === dirs) return;
      this.listed = dirs;
      const bottom = innerHeight * 0.12 + this.text.offsetHeight + 12;
      const fit = Math.floor((innerHeight - bottom - 28) / ROW);
      const wide = Math.min(3, Math.max(1, Math.floor((innerWidth - 28) / 284)));
      const rows = Math.min(8, next.length > wide * fit ? fit - 1 : fit);
      const shown = next.slice(0, Math.max(0, wide * rows));
      const cols = Math.min(wide, Math.ceil(shown.length / Math.min(6, rows)));
      const lines = Math.ceil(shown.length / cols);
      const line = (...texts) => {
        const el = document.createElement('div');
        el.style.cssText = 'display:flex;gap:10px;white-space:nowrap;overflow:hidden';
        for (const text of texts) {
          const part = document.createElement('div');
          part.textContent = text;
          part.style.cssText = el.children.length ? 'overflow:hidden;text-overflow:ellipsis' : 'flex:none;min-width:44px;font-weight:600';
          el.append(part);
        }
        return el;
      };
      this.list.textContent = '';
      this.list.append(...shown.map((x) => line(MG.arrows(x.dirs.slice(dirs.length)), MG.gestureLabel(x))));
      const rest = next.length - shown.length;
      if (rest) {
        const more = line(say(`ほか${rest}件`, `${rest} more`, `还有${rest}项`, `${rest} más`, `${rest} weitere`, `${rest} de plus`, `mais ${rest}`));
        more.style.gridArea = `${lines + 1} / 1 / auto / -1`;
        this.list.append(more);
      }
      this.list.style.bottom = `${bottom}px`;
      this.list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 260px))`;
      this.list.style.gridTemplateRows = `repeat(${lines}, auto)`;
      this.list.style.gridAutoFlow = 'column';
      this.list.style.display = shown.length ? 'grid' : 'none';
    },
    close() {
      clearTimeout(this.timer);
      this.box?.remove();
      this.box = null;
    },
    toast(text, ms = 1200) {
      if (this.final) return;
      this.close();
      if (!this.open()) return;
      this.text.textContent = text;
      this.text.style.display = 'block';
      document.ariaNotify?.(text); // Chrome 141+
      this.timer = setTimeout(() => this.close(), ms);
    },
  };

  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Without overflow on html, body's overflow applies to the page and body itself does not scroll.
  const bodyIsPage = () => {
    const html = getComputedStyle(document.documentElement);
    return html.overflowX === 'visible' && html.overflowY === 'visible';
  };

  // Negative in right-to-left pages and reversed flex containers.
  function scrollRange(el, axis) {
    const s = getComputedStyle(el);
    const flex = s.display.endsWith('flex') ? s.flexDirection : '';
    const reversed = axis === 'y' ? flex === 'column-reverse'
      : s.writingMode === 'vertical-rl' || (s.direction === 'rtl') !== (flex === 'row-reverse');
    const length = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    return reversed ? [-length, 0] : [0, length];
  }

  function canScroll(el, axis, sign) {
    const root = el === document.scrollingElement;
    const style = getComputedStyle(!root ? el : bodyIsPage() && document.body ? document.body : document.documentElement);
    const flow = axis === 'y' ? style.overflowY : style.overflowX;
    if (root ? flow === 'hidden' || flow === 'clip' : !/auto|scroll|overlay/.test(flow)) return false;
    const pos = axis === 'y' ? el.scrollTop : el.scrollLeft;
    const [min, max] = scrollRange(el, axis);
    if (max - min < 2) return false;
    if (!sign) return true;
    return sign < 0 ? pos > min + 1 : pos < max - 1;
  }

  const outer = (n) => n.assignedSlot ?? n.parentNode ?? n.host;

  function findScroller(from, axis, sign) {
    for (let n = from; n; n = outer(n)) {
      if (n === document.body && bodyIsPage()) continue;
      if (n instanceof Element && n !== document.scrollingElement && n !== document.documentElement && canScroll(n, axis, sign)) return n;
      if (sign && n instanceof Element && n !== document.scrollingElement && n !== document.documentElement && canScroll(n, axis, 0)
        && getComputedStyle(n)[axis === 'y' ? 'overscrollBehaviorY' : 'overscrollBehaviorX'] !== 'auto') return null;
    }
    const root = document.scrollingElement;
    return root && canScroll(root, axis, sign) ? root : null;
  }

  // back: where to return, null once returned / to: destination / until: treated as still moving to the destination
  // before this time
  const jumps = new WeakMap();

  function jump(el, to, back, behavior) {
    const time = performance.now();
    const move = { back, to, time, until: behavior === 'smooth' ? time + 3000 : 0 }; // 3 s limit in case scrollend never arrives
    jumps.set(el, move);
    // Turning the wheel midway fires scrollend while the scroll is still running.
    const source = el === document.scrollingElement ? document : el;
    const onEnd = async () => {
      const y = el.scrollTop;
      await new Promise((r) => setTimeout(r, 100));
      if (el.scrollTop !== y) return;
      move.until = 0;
      source.removeEventListener('scrollend', onEnd);
    };
    source.addEventListener('scrollend', onEnd);
    el.scrollTo({ top: to, behavior });
  }

  function jumpToEnd(el, end, behavior) {
    const [min, max] = scrollRange(el, 'y');
    const to = end < 0 ? min : max;
    const last = jumps.get(el);
    const near = (y) => Math.abs(el.scrollTop - y) < 2;
    const moving = last && performance.now() < last.until;
    if (!moving && near(to)) return void el.scrollTo({ top: to, behavior });
    // If still at or moving to the last destination, the reading position is the one in the last record. The
    // destination moves when the content shrinks.
    const still = moving || (last && near(Math.min(max, Math.max(min, last.to))));
    jump(el, to, still ? last.back ?? last.to : el.scrollTop, behavior);
  }

  function jumpBack(from, behavior) {
    let found = null;
    const look = (el) => {
      const move = jumps.get(el);
      if (move && move.back !== null && !(move.time <= jumps.get(found)?.time) && canScroll(el, 'y', 0)) found = el;
    };
    for (let n = from; n; n = outer(n)) look(n);
    look(document.scrollingElement);
    if (found) jump(found, jumps.get(found).back, null, behavior);
    else if (!isTop) send({ type: 'top', action: 'scrollReturn' });
    else overlay.toast(say('戻る位置がありません', 'No position to return to', '没有可返回的位置', 'No hay ninguna posición a la que volver', 'Keine Position zum Zurückkehren', 'Aucune position à laquelle revenir', 'Não há posição para a qual voltar'));
  }

  function scrollAction(action, from) {
    const behavior = reduceMotion() ? 'instant' : 'smooth';
    if (action === 'scrollReturn') return jumpBack(from, behavior);
    const axis = action === 'scrollLeft' || action === 'scrollRight' ? 'x' : 'y';
    const el = findScroller(from, axis, 0);
    if (!el) {
      if (!isTop) send({ type: 'top', action });
      return;
    }
    const h = el.clientHeight * 0.85;
    const w = el.clientWidth * 0.85;
    switch (action) {
      case 'scrollUp': el.scrollBy({ top: -h, behavior }); break;
      case 'scrollDown': el.scrollBy({ top: h, behavior }); break;
      case 'scrollLeft': el.scrollBy({ left: -w, behavior }); break;
      case 'scrollRight': el.scrollBy({ left: w, behavior }); break;
      case 'scrollTop': jumpToEnd(el, -1, behavior); break;
      case 'scrollBottom': jumpToEnd(el, 1, behavior); break;
    }
  }

  const CHAPTER = {
    prevChapter: { rel: 'prev', text: /^[<«‹←\s]*(前|前へ|前の(ページ|章|記事|話)(へ)?|prev|previous( page| chapter)?|上一(页|章|篇)|((página|capítulo) )?anterior|vorherige[rs]?( seite| kapitel)?|((page|chapitre) )?précédente?)$/i },
    nextChapter: { rel: 'next', text: /^(次|次へ|次の(ページ|章|記事|話)(へ)?|next( page| chapter)?|下一(页|章|篇)|((página|capítulo) )?(siguiente|seguinte)|nächste[rs]?( seite| kapitel)?|weiter|((page|chapitre) )?suivante?|próxim(a|o|a página|o capítulo))[>»›→\s]*$/i },
  };

  function findChapter({ rel, text }) {
    const links = [...document.querySelectorAll('link[rel][href], a[href]')].filter((a) => /^https?:/.test(a.href));
    return links.find((a) => a.relList.contains(rel)) ?? links.find((a) => a.localName === 'a' && text.test(a.textContent.trim()));
  }

  function topAction(action) {
    if (action === 'stop') {
      window.stop();
    } else if (action === 'parentUrl') {
      const u = new URL(location.href);
      if (u.search || u.hash) u.search = u.hash = '';
      else u.pathname = u.pathname.replace(/[^/]*\/?$/, '');
      if (u.href !== location.href) location.assign(u.href);
      else overlay.toast(say('これより上の階層はありません', 'Already at the top level', '已经是最上级', 'Ya está en el nivel superior', 'Bereits auf der obersten Ebene', 'Déjà au niveau le plus haut', 'Já está no nível mais alto'));
    } else {
      const link = findChapter(CHAPTER[action]);
      if (link) location.assign(link.href);
      else overlay.toast(say('移動先のリンクが見つかりません', 'No matching link on this page', '此页面上没有相应的链接', 'No se encontró el enlace en esta página', 'Kein passender Link auf dieser Seite', 'Aucun lien correspondant sur cette page', 'Nenhum link correspondente nesta página'));
    }
  }

  async function copy(text, what, html) {
    if (!text) return overlay.toast(say('コピーする文字がありません', 'Nothing to copy', '没有可复制的内容', 'No hay nada que copiar', 'Nichts zum Kopieren', 'Rien à copier', 'Nada para copiar'));
    let done = false;
    const onCopy = (e) => {
      e.clipboardData.setData('text/plain', text);
      if (html) e.clipboardData.setData('text/html', html);
      e.preventDefault();
      e.stopImmediatePropagation();
      done = true;
    };
    // navigator.clipboard is unavailable on http pages.
    window.addEventListener('copy', onCopy, true);
    try {
      done = document.execCommand('copy') && done;
    } finally {
      window.removeEventListener('copy', onCopy, true);
    }
    if (!done) {
      const blob = (type, data) => ({ [type]: new Blob([data], { type }) });
      const item = () => new ClipboardItem({ ...blob('text/plain', text), ...(html && blob('text/html', html)) });
      try {
        await navigator.clipboard.write([item()]);
        done = true;
      } catch {}
    }
    overlay.toast(done ? say(`${what}をコピーしました`, `Copied the ${what}`, `已复制${what}`, `Copiado: ${what}`, `Kopiert: ${what}`, `Copié : ${what}`, `Copiado: ${what}`)
      : say('コピーできませんでした。ボタンを押してから5秒以内に離してください', 'Could not copy. Release the button within 5 seconds of pressing it', '无法复制。请在按下按键后5秒内松开', 'No se pudo copiar. Suelte el botón antes de 5 segundos', 'Kopieren nicht möglich. Lassen Sie die Taste innerhalb von 5 Sekunden nach dem Drücken los', 'Copie impossible. Relâchez le bouton moins de 5 secondes après avoir appuyé', 'Não foi possível copiar. Solte o botão em até 5 segundos'));
  }

  // The page controls the title, so escape it to keep it from becoming markup where it is pasted.
  function copyLink({ url, title }) {
    const name = title.replace(/\s+/g, ' ').trim() || url;
    const html = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
    // An underscore inside a word, as in snake_case, is not Markdown emphasis.
    const label = name.replace(/[\\`*~[\]<>]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\$&');
    const target = url.replace(/[\\`()<> ]/g, (c) => '%' + c.charCodeAt().toString(16).toUpperCase());
    // Markdown decodes entities such as &lt; too.
    const markdown = `[${label}](${target})`.replace(/&(?=#?\w+;)/g, '\\&');
    return copy(markdown, say('リンク', 'link', '链接', 'enlace', 'Link', 'lien', 'link'), `<a href="${html(url)}">${html(name)}</a>`);
  }

  const videosIn = (root) => [...root.querySelectorAll('*')].flatMap((el) => (el.localName === 'video' ? [el] : el.shadowRoot ? videosIn(el.shadowRoot) : []));

  function findVideo(at) {
    const under = (r) => !!at && at.x >= r.left && at.x < r.right && at.y >= r.top && at.y < r.bottom;
    const [best] = videosIn(document).map((video) => ({ video, r: video.getBoundingClientRect() }))
      .filter(({ r }) => r.width && r.height)
      .map(({ video, r }) => ({ video, rank: [under(r), !video.paused, r.width * r.height] }))
      .sort((a, b) => b.rank[0] - a.rank[0] || b.rank[1] - a.rank[1] || b.rank[2] - a.rank[2]);
    return best?.video;
  }

  async function exitPip() {
    if (!document.pictureInPictureElement) return false;
    await document.exitPictureInPicture();
    return true;
  }

  async function togglePip(at) {
    try {
      // Each frame knows only its own video in the small window.
      if (await exitPip() || (await send({ type: 'exitPip' })).value) return;
      const video = findVideo(at);
      if (video) return void await video.requestPictureInPicture();
    } catch (error) {
      if (error.name === 'NotAllowedError') return overlay.toast(say('小窓にできませんでした。ボタンを押してから5秒以内に離してください', 'Could not start picture-in-picture. Release the button within 5 seconds of pressing it', '无法开启画中画。请在按下按键后5秒内松开', 'No se pudo activar la imagen en imagen. Suelte el botón antes de 5 segundos', 'Bild-in-Bild nicht möglich. Lassen Sie die Taste innerhalb von 5 Sekunden nach dem Drücken los', 'Mode PIP impossible. Relâchez le bouton moins de 5 secondes après avoir appuyé', 'Não foi possível ativar o picture-in-picture. Solte o botão em até 5 segundos'));
      return overlay.toast(say('この動画は小窓にできません', 'This video cannot be shown in picture-in-picture', '此视频无法以画中画显示', 'Este vídeo no se puede ver en imagen en imagen', 'Dieses Video kann nicht als Bild-in-Bild angezeigt werden', 'Cette vidéo ne peut pas être affichée en mode PIP', 'Este vídeo não pode ser exibido em picture-in-picture'));
    }
    if (!isTop) send({ type: 'top', action: 'pip' });
    else overlay.toast(say('動画が見つかりません。動画の上から描き始めてください', 'No video found. Start the gesture on the video', '未找到视频。请从视频上开始绘制手势', 'No se encontró ningún vídeo. Empiece el gesto sobre el vídeo', 'Kein Video gefunden. Beginnen Sie die Geste auf dem Video', 'Aucune vidéo trouvée. Commencez le geste sur la vidéo', 'Nenhum vídeo encontrado. Comece o gesto sobre o vídeo'), 2500);
  }

  const pageInfo = () => ({ url: location.href, title: document.title, host });
  const topPage = async () => (isTop ? pageInfo() : (await send({ type: 'topInfo' })).value);
  const toastNotCopied = () => overlay.toast(say('コピーできませんでした', 'Could not copy', '无法复制', 'No se pudo copiar', 'Kopieren nicht möglich', 'Copie impossible', 'Não foi possível copiar'));

  async function copyQuote(text) {
    const info = await topPage();
    if (!info) return toastNotCopied();
    const source = [info.title.replace(/\s+/g, ' ').trim(), info.url].filter(Boolean).join('\n');
    return copy(`${text.trim()}\n\n${source}`, say('文字と出典', 'text and its source', '文字和出处', 'texto y fuente', 'Text und Quelle', 'texte et source', 'texto e fonte'));
  }

  async function openTab(url, background) {
    const res = await send({ type: 'open', url, background });
    if (!res.ok) overlay.toast(say('このリンクは開けません', 'This link cannot be opened', '无法打开此链接', 'No se puede abrir este enlace', 'Dieser Link kann nicht geöffnet werden', 'Impossible d’ouvrir ce lien', 'Não é possível abrir este link'));
  }

  const pointOf = (e) => ({ x: e.clientX, y: e.clientY });

  async function run(action, from, at) {
    const where = MG.ACTIONS[action].where;
    if (where === 'scroll') return scrollAction(action, from);
    if (where === 'top') return isTop ? topAction(action) : void send({ type: 'top', action });
    if (where === 'video') return togglePip(at);
    if (where === 'copy') {
      const info = await topPage();
      if (!info) return toastNotCopied();
      if (action === 'copyLink') return copyLink(info);
      return action === 'copyUrl' ? copy(info.url, 'URL') : copy(info.title, say('タイトル', 'title', '标题', 'título', 'Titel', 'titre', 'título'));
    }
    if (where === 'tab') {
      const res = await send({ type: 'tab', action });
      if (!active) return;
      const name = MG.quote(MG.ACTIONS[action].label);
      if (!res.ok) overlay.toast(say(`${name}を実行できませんでした`, `Could not run ${name}`, `无法执行${name}`, `No se pudo ejecutar ${name}`, `${name} konnte nicht ausgeführt werden`, `Impossible d’exécuter ${name}`, `Não foi possível executar ${name}`));
      else if (res.value.silent) overlay.toast(say('音が出ているほかのタブはありません', 'No other tab is playing sound', '没有其他正在播放声音的标签页', 'No hay otras pestañas con sonido', 'Kein anderer Tab gibt Ton wieder', 'Aucun autre onglet n’émet de son', 'Nenhuma outra guia está reproduzindo som'));
    }
  }

  let gesture = null;
  let rightDownHere = false;
  let blockMenu = false;
  let blockClick = false;
  let justShown = false;
  let leftDown = null;
  let lastMenu = { time: -1e9, x: 0, y: 0 };
  let menuHintTimer = 0;
  let wheelArmed = false;
  let lastWheel = 0;

  const targetOf = (e) => e.composedPath()[0] ?? e.target;
  const swallow = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const toastLost = () => overlay.toast(say('途中の動きを読み取れなかったため、取り消しました', 'Canceled because part of the movement was missed', '未能读取部分移动，已取消', 'Cancelado: no se pudo leer parte del movimiento', 'Abgebrochen, weil ein Teil der Bewegung nicht erfasst wurde', 'Annulé : une partie du mouvement n’a pas été détectée', 'Cancelado porque parte do movimento não foi lida'));

  function endGesture() {
    if (gesture?.shown) overlay.close();
    clearTimeout(guideTimer);
    stopMoves();
    gesture = null;
  }

  // Without pointer capture, moves over an iframe go to that frame and the shape is misread.
  let pointerId = null;
  let captured = null;

  // Chrome sends pointerdown but no mouse events to disabled form controls. Other content of a disabled fieldset gets both.
  const onDisabled = (e) => !!(targetOf(e) instanceof Element && targetOf(e).closest(':disabled:not(fieldset)'));

  function onPointerDown(e) {
    if (!e.isTrusted || e.pointerType !== 'mouse') return;
    pointerId = e.pointerId;
    pointerHere = true;
    // pointerdown fires only when no other button is held, so any earlier combination is over. mousedown may not follow
    // if the page cancels pointerdown.
    blockClick = false;
    if (e.button === 2 && onDisabled(e)) onMouseDown(e);
  }

  function onPointerEnd(e) {
    if (!e.isTrusted || e.pointerType !== 'mouse') return;
    pointerHere = false;
    pointerUpAt = e.timeStamp;
    if (e.type === 'pointerup' && e.button === 2 && onDisabled(e)) onMouseUp(e);
  }

  function capturePointer(e) {
    // Capturing now would open the menu for the whole page instead of the control. onPointerMove captures later.
    if (onDisabled(e)) return;
    if (e.composedPath().some((n) => n instanceof Element && n.hasPointerCapture(pointerId))) return;
    try {
      targetOf(e).setPointerCapture(pointerId);
      captured = targetOf(e);
    } catch { /* The 'enter' message from the other frame cancels the gesture. */ }
  }

  function captureByPage(e) {
    try {
      document.documentElement.setPointerCapture(e.pointerId);
      captured = document.documentElement;
    } catch {}
  }

  function onLostCapture(e) {
    if (!e.isTrusted || !gesture || !(e.buttons & 2) || gesture.from.isConnected) return;
    captureByPage(e);
  }

  function releasePointer() {
    if (captured?.hasPointerCapture(pointerId)) captured.releasePointerCapture(pointerId);
    captured = null;
  }

  // Wheel and contextmenu events go to the frame under the mouse even during capture, so frames notify each other.
  // window.length misses iframes in shadow DOM, so don't use it to skip this.
  const tellFrames = (kind, at) => send({ type: 'frames', kind, ...at });
  let toldEnter = false;

  // On Windows the menu can open in another frame before that frame gets the 'start' message, and it can't wait for the
  // message. So a frame that saw no press judges by the distance from the press, or blocks if it was not told of one.
  let pointerHere = false;
  let pointerUpAt = -1e9;
  let pressAway = null;
  function draggedInto(e) {
    // The menu key sends button -1.
    if (e.button !== 2 || e.pointerType !== 'mouse') return false;
    // The menu event that follows a release has nearly the same timeStamp.
    if (pointerHere || e.timeStamp - pointerUpAt < 50) return false;
    return !pressAway || Math.hypot(e.screenX - pressAway.x, e.screenY - pressAway.y) >= settings.minLength;
  }

  let menuTimer = 0;
  function releaseMenuLater() {
    clearTimeout(menuTimer);
    menuTimer = setTimeout(() => { if (!rightDownHere) blockMenu = false; }, 300);
  }

  function onFrameMessage(msg) {
    const { kind } = msg;
    // After a tab switch with a button held, the old tab never gets the release.
    if (kind === 'left' && settings) {
      // With another window, the release can still arrive here. Its click must stay blocked.
      const used = [blockClick, leftDown];
      rightDownHere = false; // Every frame gets this message, so keep cancelAll from sending it again.
      cancelAll();
      [blockClick, leftDown] = used;
    }
    if (kind === 'arrived') justShown = true;
    if (kind === 'dragEnd') visit = null;
    if (!active) return;
    if (kind === 'drag' && !drag) {
      visit = { from: msg.from, accepted: false };
      lastDragPoint = null;
      listenDropLast();
    }
    if (kind === 'dragTo') onRemoteDrag(msg);
    if (kind === 'arrived' || kind === 'left' || kind === 'press') armWheel(true);
    if (kind === 'press') pressAway = { x: msg.x, y: msg.y };
    if (kind === 'up' || kind === 'end') pressAway = null;
    if (kind === 'enter' && gesture) {
      gesture.broken = true;
      show();
    }
    // start: gesture began / cancel: used by the wheel or a button combination / up: released in another frame / end:
    // released in the frame where it was pressed
    if (kind === 'cancel' || kind === 'up') endGesture();
    if (kind === 'start' || kind === 'cancel') {
      clearTimeout(menuTimer);
      blockMenu = true;
    }
    if (kind === 'cancel') lastMenu.time = -1e9;
    if (kind === 'up') rightDownHere = false;
    if ((kind === 'up' || kind === 'end') && !rightDownHere) {
      armWheel(false);
      releaseMenuLater();
    }
  }

  function cancelAll() {
    if (rightDownHere) tellFrames('end');
    endGesture();
    releasePointer();
    if (drag) endDrag();
    visit = null;
    armWheel(false);
    rightDownHere = blockMenu = blockClick = false;
    leftDown = null;
  }

  // A non-passive wheel listener slows scrolling, so it is attached only while a button is held.
  function armWheel(on) {
    if (on === wheelArmed) return;
    wheelArmed = on;
    if (on) window.addEventListener('wheel', onHeldWheel, { capture: true, passive: false });
    else window.removeEventListener('wheel', onHeldWheel, { capture: true });
  }

  // Waits out the time in which a second right-click opens the menu.
  function hintMenu() {
    menuHintTimer = setTimeout(async () => {
      const res = await send({ type: 'menuHint' });
      if (!res.value || gesture || !active) return;
      overlay.toast(say('右クリックメニューは、同じ場所で続けて2回右クリックすると出ます', 'To open the right-click menu, right-click twice in a row in the same place', '要打开右键菜单，请在同一位置连续右键点击两次', 'Para abrir el menú contextual, haga clic derecho dos veces seguidas en el mismo lugar', 'Für das Kontextmenü klicken Sie zweimal hintereinander an derselben Stelle mit der rechten Maustaste', 'Pour ouvrir le menu contextuel, faites deux clics droits de suite au même endroit', 'Para abrir o menu de contexto, clique com o botão direito duas vezes seguidas no mesmo lugar'), 4000);
    }, 600);
  }

  function onMouseDown(e) {
    if (!e.isTrusted) return;
    clearTimeout(menuHintTimer);
    justShown = false;
    if (!active) return;
    const rocker = e.button === 0 && e.buttons & 2 ? settings.rocker.right
      : e.button === 2 && e.buttons & 1 ? settings.rocker.left : null;
    if (rocker?.enabled) {
      swallow(e);
      endGesture();
      if (e.button === 0) tellFrames('cancel');
      blockMenu = true;
      blockClick = true;
      rightDownHere ||= e.button === 2;
      if (e.button === 0) leftDown = null;
      run(rocker.action, targetOf(e), pointOf(e));
      return;
    }
    if (e.button === 0) {
      blockClick = false;
      leftDown = e;
    }
    if (e.button === 2) {
      blockMenu = false;
      rightDownHere = true;
      endGesture();
      gesture = { rec: new MG.Recognizer(e.clientX, e.clientY, settings.minLength), from: targetOf(e), shown: false, broken: false, rest: null, guide: false };
      lastMove = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      startMoves();
      capturePointer(e);
      tellFrames('press', { x: e.screenX, y: e.screenY });
    }
    if (e.button === 0 || e.button === 2) armWheel(true);
  }

  // A lost move removes a corner and turns the shape into another action. On a busy page Chrome sends only the last
  // position, and getCoalescedEvents returns the rest. It is missing on http pages, so there a move during a stall
  // cancels the gesture. When Chrome itself freezes, the moves are gone, so a long gap with a jump cancels. Remote
  // desktops always send coarse positions, so compare with the recent rate.
  const GAP = 100;
  let moves = [];
  let beat = 0;
  let beatAt = 0;
  let stallEnd = 0;

  let lastMove = null;
  const gaps = [];
  const steps = [];
  const keep = (list, v) => { if (list.push(v) > 15) list.shift(); };

  function wasLost(gap, jump, single) {
    const usual = gaps.length < 5 ? 0 : gaps.toSorted((a, b) => a - b)[gaps.length >> 1];
    const long = gap > Math.max(GAP, usual * 2.5);
    // The first move after a pause is short. On http pages moves arrive merged, so allow more.
    const near = Math.max(16, settings.minLength) * (single ? 1 : 1.5);
    const lost = long && jump > (usual < 20 ? near : Math.max(near, ...steps.map((s) => s * 1.5)));
    keep(gaps, gap);
    if (!long) keep(steps, jump);
    return lost;
  }

  function onPointerMove(e) {
    if (!active || !e.isTrusted || e.pointerType !== 'mouse') return;
    const points = e.getCoalescedEvents?.() ?? [];
    for (const p of points.length ? points : [e]) {
      const jump = lastMove ? Math.hypot(p.clientX - lastMove.x, p.clientY - lastMove.y) : 0;
      if (jump && wasLost(p.timeStamp - lastMove.time, jump, points.length > 0) && gesture) gesture.broken = true;
      if (jump || !lastMove) lastMove = { x: p.clientX, y: p.clientY, time: p.timeStamp };
    }
    if (!gesture) return;
    moves.push(...points);
    if (onDisabled(e)) captureByPage(e);
  }

  function checkBeat() {
    const now = performance.now();
    if (now - beatAt > GAP) stallEnd = now;
    beatAt = now;
  }

  function startMoves() {
    moves = [];
    stopMoves();
    if (PointerEvent.prototype.getCoalescedEvents) return;
    beatAt = performance.now();
    beat = setInterval(checkBeat, 20);
  }

  function stopMoves() {
    clearInterval(beat);
    beat = stallEnd = 0;
  }

  function addMoves(e) {
    const { rec } = gesture;
    if (beat) {
      const last = rec.points.at(-1);
      const moved = last.x !== e.clientX || last.y !== e.clientY;
      checkBeat();
      // If the mouse moved during the stall, the first move is timestamped before the stall ends, or within the next
      // frame.
      if (stallEnd && moved && e.timeStamp <= stallEnd + 20) gesture.broken = true;
      stallEnd = 0;
    }
    for (const p of moves) rec.add(p.clientX, p.clientY);
    moves = [];
    rec.add(e.clientX, e.clientY);
  }

  const PAUSE = 500;
  let guideTimer = 0;

  function waitPause({ clientX: x, clientY: y }) {
    const { rest } = gesture;
    if (gesture.guide || (rest && Math.hypot(x - rest.x, y - rest.y) < 4)) return;
    gesture.rest = { x, y };
    clearTimeout(guideTimer);
    guideTimer = setTimeout(() => {
      gesture.guide = true;
      show();
    }, PAUSE);
  }

  async function countClosing(action) {
    const asked = gesture;
    asked.closing = { action, tabs: null };
    const res = await send({ type: 'countClosing', action });
    if (!res.ok || gesture !== asked || asked.closing.action !== action) return;
    asked.closing.tabs = res.value;
    show();
  }

  function actionText(hit) {
    const { action } = hit;
    const n = gesture.closing?.action === action ? gesture.closing.tabs : null;
    return MG.gestureLabel(hit) + (n === null ? '' : say(`(タブ${n}件)`, ` (tabs: ${n})`, `（标签页：${n}）`, ` (pestañas: ${n})`, ` (Tabs: ${n})`, ` (onglets : ${n})`, ` (guias: ${n})`));
  }

  function show() {
    const { rec, guide, broken } = gesture;
    if (!rec.dirs) return;
    const hit = MG.findGesture(settings.gestures, rec.dirs, host);
    const many = !!hit && !!MG.ACTIONS[hit.action].closesMany;
    overlay.draw(rec.points);
    overlay.label(`${MG.arrows(rec.dirs)}  ${hit ? actionText(hit) : say('割り当てなし', 'Not assigned', '未分配', 'Sin asignar', 'Nicht zugewiesen', 'Non attribué', 'Não atribuído')}`, many);
    overlay.guide(rec.dirs, guide && !broken && settings.ui.guide ? MG.nextGestures(settings.gestures, rec.dirs, host) : []);
    if (many && settings.ui.label && gesture.closing?.action !== hit.action) countClosing(hit.action);
  }

  function track(e) {
    addMoves(e);
    if (!gesture.rec.dirs) return;
    if (!gesture.shown) {
      gesture.shown = true;
      tellFrames('start');
    }
    waitPause(e);
    show();
  }

  function onMouseMove(e) {
    if (!e.isTrusted || !active) return;
    visit = null; // mousemove never fires during a drag.
    if (!(e.buttons & 2)) {
      toldEnter = false;
    } else if (!rightDownHere && !toldEnter) {
      toldEnter = true;
      tellFrames('enter');
    }
    if (!gesture) {
      if (e.buttons & 2) armWheel(true);
      return;
    }
    if (!(e.buttons & 2)) {
      endGesture();
      tellFrames('end');
      rightDownHere = false;
      armWheel(false);
      return;
    }
    track(e);
  }

  function finishGesture() {
    const { rec, from } = gesture;
    if (rec.dirs) gesture.shown = true;
    endGesture();
    if (!rec.dirs) return;
    const hit = MG.findGesture(settings.gestures, rec.dirs, host);
    if (hit?.action === 'openPage') openTab(hit.url, false);
    else if (hit) run(hit.action, from, rec.points[0]);
  }

  function onMouseUp(e) {
    if (!e.isTrusted) return;
    if (!(e.buttons & 3)) armWheel(false);
    if (!active) {
      if (e.button === 2 && justShown) {
        blockMenu = true;
        setTimeout(() => { blockMenu = false; }, 300);
      }
      return;
    }
    if (e.button === 0) {
      if (blockClick && !leftDown) swallow(e);
      leftDown = null;
      // click fires right after this. If it doesn't, don't block the next one.
      setTimeout(() => { blockClick = false; }, 0);
    }
    if (e.button !== 2) return;
    toldEnter = false;
    tellFrames(rightDownHere ? 'end' : 'up');
    if (!rightDownHere) blockMenu = true;
    rightDownHere = false;
    // Windows shows the menu right after this. Elsewhere, don't block the next one.
    releaseMenuLater();
    if (!gesture) return;
    addMoves(e);
    if (gesture.rec.dirs) {
      blockMenu = true;
      lastMenu.time = -1e9;
    }
    if (gesture.broken) {
      const { dirs } = gesture.rec;
      endGesture();
      if (dirs) toastLost();
    } else {
      if (gesture.menuHeld && !gesture.rec.dirs) hintMenu();
      finishGesture();
    }
  }

  function onContextMenu(e) {
    if (!e.isTrusted || !(active || blockMenu)) return;
    if (gesture && !blockMenu) {
      // Mac and Linux open the menu on press, so show it only on a double right-click.
      const again = e.timeStamp - lastMenu.time < 500 && Math.hypot(e.clientX - lastMenu.x, e.clientY - lastMenu.y) < 10;
      lastMenu = again ? { time: -1e9, x: 0, y: 0 } : { time: e.timeStamp, x: e.clientX, y: e.clientY };
      if (!again) {
        gesture.menuHeld = true;
        return swallow(e);
      }
      // The release may not arrive while the menu is open.
      endGesture();
      rightDownHere = false;
      armWheel(false);
      return;
    }
    if (blockMenu || draggedInto(e)) {
      swallow(e);
      if (!(e.buttons & 2)) blockMenu = false;
    }
  }

  function onClick(e) {
    // pointerType is empty for keyboard clicks.
    if (!e.isTrusted || !blockClick || !e.pointerType) return;
    blockClick = false;
    if (active) swallow(e);
  }

  const isEditable = (n) => n instanceof Element && (n.closest('input, textarea, select') || n.isContentEditable);

  const pageDrag = (e) => !leftDown || leftDown.defaultPrevented || Math.hypot(e.screenX - leftDown.screenX, e.screenY - leftDown.screenY) > 10;

  function heldWheel(e) {
    if (!e.isTrusted || !active || e.ctrlKey || !e.deltaY) return false;
    const right = !!(e.buttons & 2);
    const cfg = right ? settings.wheel.right : e.buttons & 1 ? settings.wheel.left : null;
    if (!cfg?.enabled) return false;
    if (!right && (pageDrag(e) || !getSelection()?.isCollapsed || isEditable(targetOf(e)))) return false;
    if (right) {
      endGesture();
      blockMenu = true;
    } else {
      blockClick = true;
    }
    if (e.timeStamp - lastWheel > 120) {
      lastWheel = e.timeStamp;
      // Otherwise a gesture started in another frame would also run on release.
      if (right) tellFrames('cancel');
      run(e.deltaY < 0 ? cfg.up : cfg.down, targetOf(e), pointOf(e));
    }
    return true;
  }

  function onHeldWheel(e) {
    if (heldWheel(e)) swallow(e);
    else if (!(e.buttons & 3)) armWheel(false);
  }

  // After a tab switch with the right button held, this tab has no record of the press.
  function onPassiveWheel(e) {
    if (wheelArmed || !(e.buttons & 2)) return;
    armWheel(true);
    heldWheel(e);
  }

  // dragover and drop go to the frame under the mouse. Other frames send only positions to the frame where the drag
  // began. Never send the link or text to them.
  let drag = null;
  let visit = null;

  function dragSource(e) {
    const t = targetOf(e);
    const el = t instanceof Element ? t : t?.parentElement;
    if (!el || isEditable(el)) return null;
    const data = e.dataTransfer;
    if (!data) return null;
    if (el.closest('[draggable="true"]')) return null;
    if (data.types.includes('text/uri-list')) {
      const link = el.closest('a[href], area[href]');
      if (link) return { kind: 'link', url: link.href, text: link.textContent.trim() };
      if (el instanceof HTMLImageElement) return { kind: 'image', url: el.currentSrc || el.src };
      return null;
    }
    const text = data.getData('text/plain');
    return text ? { kind: 'text', text } : null;
  }

  // Re-register to run after the page's own window listeners and see whether it took the drop.
  function listenDropLast() {
    for (const [type, fn] of [['dragover', onDragOver], ['drop', onDrop]]) {
      window.removeEventListener(type, fn);
      window.addEventListener(type, fn);
    }
  }

  const place = (e) => ({ x: e.clientX, y: e.clientY, screenX: e.screenX, screenY: e.screenY });

  // Chrome doesn't report drag moves inside cross-site iframes, so a drag that passes through one and returns is
  // misread. Everything outside a cross-site parent is hidden too.
  function hiddenAt(x, y, win = window) {
    if (x < 0 || y < 0 || x >= win.innerWidth || y >= win.innerHeight) {
      if (win.parent === win) return false;
      let frame = null;
      try { frame = win.frameElement; } catch {}
      if (!frame) return true;
      const r = frame.getBoundingClientRect();
      return hiddenAt(x + r.left + frame.clientLeft, y + r.top + frame.clientTop, win.parent);
    }
    let el = win.document.elementFromPoint(x, y);
    for (let inner; (inner = el?.shadowRoot?.elementFromPoint(x, y)) && inner !== el;) el = inner;
    return el?.localName === 'iframe' && !el.contentDocument;
  }

  function hiddenWithin({ x, y }, reach) {
    for (let r = 8; r <= reach; r += r < 16 ? 8 : 16) {
      for (let k = 0; k < 16; k++) if (hiddenAt(x + r * Math.cos(k * Math.PI / 8), y + r * Math.sin(k * Math.PI / 8))) return true;
    }
    return false;
  }

  // near() takes about 10 ms on large pages, so it runs once when events pause, not on every move. It doesn't wait for
  // the next event because the layout may change by then.
  let lastDragPoint = null;
  let nearTimer = 0;
  function dragPoint(e) {
    const p = { t: Date.now(), x: e.clientX, y: e.clientY };
    const prev = lastDragPoint;
    lastDragPoint = p;
    const ahead = prev ? Math.hypot(p.x - prev.x, p.y - prev.y) * 2 : 0;
    let found = null;
    const look = () => {
      found = hiddenWithin(p, !prev || (ahead && p.t - prev.t > 25) ? 64 : 16);
      for (let k = 16; k < ahead && !found; k += 16) found = hiddenAt(p.x + (p.x - prev.x) * 2 * k / ahead, p.y + (p.y - prev.y) * 2 * k / ahead);
      return found;
    };
    const near = () => found ?? look();
    clearTimeout(nearTimer);
    nearTimer = setTimeout(near, GAP / 2);
    return { t: p.t, x: e.screenX, y: e.screenY, near };
  }

  // Chrome also hides moves while it prepares the drag, so allow a longer gap at the start.
  function dragLost({ known }) {
    const list = known.toSorted((p, q) => p.t - q.t);
    return list.some((q, i) => {
      const p = list[i - 1];
      return p && (p.x !== q.x || p.y !== q.y) && q.t - p.t > (p.t - list[0].t < 300 ? GAP * 2 : GAP) && p.near();
    });
  }

  async function onDragStart(e) {
    if (!e.isTrusted || !active || e.defaultPrevented) return;
    const src = dragSource(e);
    listenDropLast();
    visit = null;
    lastDragPoint = null;
    drag = src && {
      ...src, rec: new MG.Recognizer(e.clientX, e.clientY, settings.minLength), accepted: false,
      path: [{ t: Date.now(), x: e.clientX, y: e.clientY }], at: place(e), based: false, zoom: 0, away: false, dropped: false,
      known: [dragPoint(e)],
    };
    if (!drag) return;
    const d = drag;
    const res = await send({ type: 'dragStart' });
    if (res.ok) d.zoom = res.value;
  }

  const dragHit = () => settings.drag[drag.kind].find((x) => x.enabled && x.dirs === drag.rec.dirs);

  const pageAccepts = (e) => e.defaultPrevented || !!isEditable(targetOf(e));

  // Chrome's split view hint shifts the page sideways during a drag and changes clientX, so use the screen position.
  // Until the zoom level is known, use clientX.
  function dragPosition(e) {
    const { zoom, based } = drag;
    if (!zoom || !based) Object.assign(drag, { at: place(e), based: true });
    return fromScreen(e.screenX, e.screenY);
  }
  function fromScreen(x, y) {
    const { at } = drag;
    const zoom = drag.zoom || 1;
    return [at.x + (x - at.screenX) / zoom, at.y + (y - at.screenY) / zoom];
  }

  function trackDrag(t, [x, y], accepted) {
    const { path } = drag;
    const last = path.at(-1);
    const late = t < last.t;
    if (!late) {
      if (accepted && !drag.accepted) overlay.close();
      drag.accepted = accepted;
    }
    if (accepted || (last.x === x && last.y === y)) return;
    path.push({ t, x, y });
    if (late) {
      path.sort((p, q) => p.t - q.t);
      drag.rec = new MG.Recognizer(path[0].x, path[0].y, settings.minLength);
      for (const p of path.slice(1)) drag.rec.add(p.x, p.y);
    } else {
      drag.rec.add(x, y);
    }
    if (!drag.rec.dirs || drag.accepted) return;
    const hit = dragHit();
    overlay.draw(drag.rec.points);
    overlay.label(`${MG.arrows(drag.rec.dirs)}  ${hit ? MG.DRAG_ACTIONS[drag.kind][hit.action] : say('割り当てなし', 'Not assigned', '未分配', 'Sin asignar', 'Nicht zugewiesen', 'Non attribué', 'Não atribuído')}`);
  }

  async function tellOrigin(e, drop) {
    const v = visit;
    const p = dragPoint(e);
    const res = await send({ type: 'dragTo', to: v.from, ...p, near: p.near(), accepted: v.accepted, drop });
    if (!res.ok && visit === v) visit = null;
  }

  function onRemoteDrag({ t, x, y, near, accepted, drop }) {
    if (!drag) return;
    drag.away = true;
    drag.known.push({ t, x, y, near: () => near });
    trackDrag(t, fromScreen(x, y), accepted);
    if (drop && !drag.dropped) finishDrag();
  }

  function onDragOver(e) {
    if (!e.isTrusted || !(drag || visit)) return;
    const accepted = pageAccepts(e);
    if (drag) drag.known.push(dragPoint(e));
    // If moves were lost, refuse the drop. After accepting, Chrome may open the link in a new tab by itself.
    if (!accepted && !(drag && dragLost(drag))) e.preventDefault();
    if (drag) {
      trackDrag(Date.now(), dragPosition(e), accepted);
    } else if (visit.x !== e.screenX || visit.y !== e.screenY || visit.accepted !== accepted) {
      Object.assign(visit, { x: e.screenX, y: e.screenY, accepted });
      tellOrigin(e, false);
    }
  }

  function endDrag() {
    overlay.close();
    drag = null;
    send({ type: 'frames', kind: 'dragEnd' });
  }

  function onDrop(e) {
    if (!e.isTrusted || !(drag || visit)) return;
    const state = drag ?? visit;
    if (e.defaultPrevented) state.accepted = true;
    if (!state.accepted) e.preventDefault();
    if (drag) {
      // On a slow page, the release can be beyond the last dragover.
      drag.known.push(dragPoint(e));
      trackDrag(Date.now(), dragPosition(e), drag.accepted);
      return finishDrag();
    }
    tellOrigin(e, true);
    visit = null;
  }

  function finishDrag() {
    const d = drag;
    if (d.accepted) return endDrag();
    if (!d.away && !dragLost(d)) return dragAction();
    // Wait for late messages from other frames.
    d.dropped = true;
    setTimeout(() => { if (drag === d) dragAction(); }, 100);
  }

  function cancelDrag() {
    const d = drag;
    endDrag();
    if (d.rec.dirs && !d.accepted && dragLost(d)) toastLost();
  }

  function onDragEnd(e) {
    if (!drag || drag.dropped) return;
    // Over an iframe, dropEffect can be none even when the drag could not be followed.
    const over = document.elementFromPoint(e.clientX, e.clientY);
    if (e.dataTransfer?.dropEffect === 'none' && !(over instanceof HTMLIFrameElement)) {
      return cancelDrag();
    }
    // A drop in another frame is reported after this.
    const d = drag;
    setTimeout(() => {
      if (drag !== d || d.dropped) return;
      const lost = !d.away && !d.accepted && over instanceof HTMLIFrameElement;
      cancelDrag();
      if (lost) overlay.toast(say('枠の中のドラッグを読み取れませんでした', 'Could not follow the drag inside the frame', '无法读取框架内的拖动', 'No se pudo leer el arrastre dentro del marco', 'Das Ziehen im Frame konnte nicht erfasst werden', 'Impossible de suivre le glissement dans le cadre', 'Não foi possível ler o arraste dentro do quadro'));
    }, 500);
  }

  async function dragAction() {
    const d = drag;
    const hit = d.rec.dirs ? dragHit() : null;
    endDrag();
    if (d.rec.dirs && dragLost(d)) return toastLost();
    if (!hit) return;
    if (hit.action === 'copyText') return copy(d.text, say('文字', 'text', '文字', 'texto', 'Text', 'texte', 'texto'));
    if (hit.action === 'copyQuote') return copyQuote(d.text);
    if (hit.action === 'copyUrl') return copy(d.url, 'URL');
    return openTab(d.url, hit.action === 'openBack');
  }

  let smoothOn = false;
  let anim = null;

  function updateSmoothScroll() {
    const on = active && settings.scroll.enabled;
    if (on === smoothOn) return;
    smoothOn = on;
    if (on) window.addEventListener('wheel', onTunedWheel, { passive: false });
    else window.removeEventListener('wheel', onTunedWheel);
  }

  let streak = { time: 0, factor: 1 };

  function onTunedWheel(e) {
    if (!e.isTrusted || e.defaultPrevented || e.ctrlKey || e.shiftKey || e.buttons || !e.deltaY || e.deltaX) return;
    const el = findScroller(targetOf(e), 'y', Math.sign(e.deltaY));
    if (!el) return;
    e.preventDefault();
    const { speed, accel, smooth } = settings.scroll;
    streak = { factor: e.timeStamp - streak.time < 150 ? Math.min(accel, streak.factor + (accel - 1) * 0.2) : 1, time: e.timeStamp };
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientHeight : 1;
    const delta = e.deltaY * unit * speed * streak.factor;
    if (!smooth || reduceMotion()) {
      el.scrollBy({ top: delta, behavior: 'instant' });
      return;
    }
    const rest = anim?.el === el && Math.sign(anim.to - el.scrollTop) === Math.sign(delta) ? anim.to - el.scrollTop : 0;
    const [min, max] = scrollRange(el, 'y');
    const next = { el, start: performance.now(), from: el.scrollTop, to: Math.min(max, Math.max(min, el.scrollTop + rest + delta)), ms: smooth };
    const running = !!anim;
    anim = next;
    if (!running) requestAnimationFrame(step);
  }

  function step(now) {
    if (!anim) return;
    const p = Math.min(1, Math.max(0, (now - anim.start) / anim.ms));
    anim.el.scrollTo({ top: anim.from + (anim.to - anim.from) * (1 - (1 - p) ** 3), behavior: 'instant' });
    if (p < 1) requestAnimationFrame(step);
    else anim = null;
  }

  const LISTENERS = [
    ['pointerdown', onPointerDown, true],
    ['pointermove', onPointerMove, true],
    ['pointerup', onPointerEnd, true],
    ['pointercancel', onPointerEnd, true],
    ['lostpointercapture', onLostCapture, true],
    ['mousedown', onMouseDown, true],
    ['mousemove', onMouseMove, true],
    ['mouseup', onMouseUp, true],
    ['contextmenu', onContextMenu, true],
    ['click', onClick, true],
    ['dragstart', onDragStart, false],
    ['dragover', onDragOver, false],
    ['drop', onDrop, false],
    ['dragend', onDragEnd, true],
    ['wheel', onPassiveWheel, { capture: true, passive: true }],
    ['blur', () => endGesture(), false],
    ['pageshow', onPageShow, false],
  ];

  // A page kept in the back/forward cache still has the buttons that were held when the user left it.
  function onPageShow(e) {
    if (!e.persisted) return;
    cancelAll();
    load();
  }

  function onMessage(msg, sender, reply) {
    if (msg.type === 'settings') apply(msg.settings);
    else if (msg.type === 'frame') onFrameMessage(msg);
    else if (msg.type === 'info') reply(pageInfo());
    else if (msg.type === 'exitPip' && document.pictureInPictureElement) {
      exitPip().then(reply, () => reply(false));
      return true; // Keeps the channel open for the reply.
    }
    else if (msg.type === 'run' && settings) run(msg.action, document.activeElement?.localName === 'iframe' ? document.activeElement : document.body);
  }

  function teardown() {
    dead = true;
    const inUse = active;
    if (settings) cancelAll();
    active = false;
    for (const [type, fn, opt] of LISTENERS) window.removeEventListener(type, fn, opt);
    if (smoothOn) window.removeEventListener('wheel', onTunedWheel);
    cursorSheet?.replaceSync('');
    if (!inUse) return;
    // An update, a removal and turning the extension off all look the same from here.
    overlay.toast(say(
      'jMouse Gestureは、更新されたか、オフになったため、このページでは止まっています。更新した後なら、ページを再読み込みすると使えます',
      'jMouse Gesture was updated or turned off, so it has stopped on this page. If it was updated, reload the page to use it',
      'jMouse Gesture已更新或已关闭，因此在此页面上已停止。如果是更新，重新加载页面后即可使用',
      'jMouse Gesture se actualizó o se desactivó y se ha detenido en esta página. Si se actualizó, vuelva a cargar la página para usarlo',
      'jMouse Gesture wurde aktualisiert oder deaktiviert und funktioniert auf dieser Seite nicht mehr. Laden Sie nach einer Aktualisierung die Seite neu, um es zu verwenden',
      'jMouse Gesture a été mis à jour ou désactivé et ne fonctionne plus sur cette page. Après une mise à jour, actualisez la page pour l’utiliser',
      'O jMouse Gesture foi atualizado ou desativado e parou nesta página. Se foi atualizado, recarregue a página para usá-lo',
    ), 6000);
    overlay.final = true;
  }

  for (const [type, fn, opt] of LISTENERS) window.addEventListener(type, fn, opt);
  chrome.runtime.onMessage.addListener(onMessage);
  load();
})();
