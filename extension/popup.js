'use strict';

const $ = (id) => document.getElementById(id);
const { say, quote } = MG;

async function request(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error);
  return res.value;
}

// null: no script on the page / '': a page without a site name, such as a local file
async function siteOf(tab) {
  const info = await chrome.tabs.sendMessage(tab.id, { type: 'info' }, { frameId: 0 }).catch(() => null);
  return info && MG.normalizeSite(new URL(info.url).hostname);
}

function show(site, { blockedSites }) {
  const by = blockedSites.filter((s) => MG.siteMatches(site, [s]));
  const wider = by.find((s) => s !== site);
  $('on').checked = !by.length;
  $('note').textContent = wider ? say(
    `無効サイトの${quote(wider)}に含まれるため、止まっています。チェックを付けると、${quote(wider)}全体で使えるようになります。`,
    `Off because it is part of the disabled site ${quote(wider)}. Selecting the box turns it on for all of ${quote(wider)}.`,
    `此网站属于已停用的${quote(wider)}，因此已停止。勾选后，整个${quote(wider)}都可以使用。`,
    `Está desactivado porque forma parte del sitio desactivado ${quote(wider)}. Si marca la casilla, se activará en todo ${quote(wider)}.`,
    `Ausgeschaltet, weil die Website zur deaktivierten Website ${quote(wider)} gehört. Wenn Sie das Kästchen aktivieren, gilt das für ganz ${quote(wider)}.`,
    `Désactivé, car ce site fait partie du site désactivé ${quote(wider)}. Si vous cochez la case, l’extension sera activée sur tout ${quote(wider)}.`,
    `Desativado porque faz parte do site desativado ${quote(wider)}. Se você marcar a caixa, a extensão será ativada em todo o site ${quote(wider)}.`,
  ) : by.length ? say('このサイトでは止まっています。', 'Off on this site.', '在此网站上已停止。', 'Desactivado en este sitio.', 'Auf dieser Website ausgeschaltet.', 'Désactivé sur ce site.', 'Desativado neste site.') : '';
}

$('settings').addEventListener('click', async () => {
  await chrome.runtime.openOptionsPage();
  close();
});

(async () => {
  const [settings, [tab]] = await Promise.all([request({ type: 'getSettings' }), chrome.tabs.query({ active: true, currentWindow: true })]);
  MG.useLanguage(settings.language);
  document.documentElement.lang = MG.lang;
  $('settings').textContent = say('ジェスチャーの設定を開く', 'Open gesture settings', '打开手势设置', 'Abrir la configuración de gestos', 'Gesteneinstellungen öffnen', 'Ouvrir les paramètres des gestes', 'Abrir as configurações de gestos');
  const site = await siteOf(tab);
  if (!site) {
    $('note').textContent = site === null
      ? say('このページでは使えません。ふつうのサイトを開いているときは、再読み込みすると使えます。', 'Not available on this page. If this is an ordinary website, reload the page to use it.', '在此页面上无法使用。如果打开的是普通网站，重新加载页面后即可使用。', 'No se puede usar en esta página. Si es un sitio web normal, vuelva a cargar la página para usarlo.', 'Auf dieser Seite nicht verfügbar. Wenn es eine gewöhnliche Website ist, laden Sie die Seite neu.', 'Indisponible sur cette page. S’il s’agit d’un site web ordinaire, actualisez la page pour l’utiliser.', 'Não disponível nesta página. Se for um site comum, recarregue a página para usar.')
      : say('このページにはサイト名がないため、ここでは止められません。', 'This page has no site name, so you cannot turn the extension off here.', '此页面没有网站名称，因此无法在此停用。', 'Esta página no tiene nombre de sitio, por lo que no se puede desactivar aquí.', 'Diese Seite hat keinen Website-Namen, daher können Sie die Erweiterung hier nicht ausschalten.', 'Cette page n’a pas de nom de site : impossible de désactiver l’extension ici.', 'Esta página não tem nome de site, por isso não é possível desativar a extensão aqui.');
    return;
  }
  $('use-text').textContent = say(`${quote(site)}で使う`, `Use on ${quote(site)}`, `在${quote(site)}上使用`, `Usar en ${quote(site)}`, `Auf ${quote(site)} verwenden`, `Utiliser sur ${quote(site)}`, `Usar em ${quote(site)}`);
  $('use').hidden = false;
  show(site, settings);
  $('on').addEventListener('change', async () => {
    try {
      show(site, await request({ type: 'useSite', site, on: $('on').checked }));
    } catch (error) {
      $('on').checked = !$('on').checked;
      $('note').textContent = say('保存できませんでした: ', 'Could not save: ', '无法保存：', 'No se pudo guardar: ', 'Speichern nicht möglich: ', 'Enregistrement impossible : ', 'Não foi possível salvar: ') + error.message;
    }
  });
})();
