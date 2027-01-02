'use strict';
(() => {
  const button = document.getElementById('install-phone');
  const label = button.querySelector('span');
  const panel = document.getElementById('install-help');
  const heading = document.getElementById('install-title');
  const state = document.getElementById('install-state');
  const close = document.getElementById('install-close');
  const here = document.getElementById('install-here');
  const copy = document.getElementById('install-copy');
  const link = document.getElementById('install-link');
  const copyState = document.getElementById('install-copy-state');
  const standalone = typeof window.matchMedia === 'function' ? window.matchMedia('(display-mode: standalone)') : null;
  const mobile = navigator.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  let installed = navigator.standalone === true || !!standalone?.matches;
  let deferred = null;
  let prompting = false;
  const url = new URL('./', window.location.href);
  url.search = ''; url.hash = '';
  link.href = url.href;
  link.textContent = url.href;

  function update() {
    button.disabled = installed || prompting;
    button.setAttribute('aria-busy', String(prompting));
    label.textContent = installed ? 'Приложение установлено' : prompting ? 'Открываем установку…' : 'Установить на телефон';
    button.setAttribute('aria-expanded', String(!panel.hidden));
    here.hidden = !deferred || installed;
    here.disabled = prompting;
  }
  function show(message) {
    panel.hidden = false;
    state.textContent = message;
    update();
    panel.scrollIntoView({block: 'nearest'});
    heading.focus({preventScroll:true});
  }
  function markInstalled() {
    installed = true;
    deferred = null;
    state.textContent = 'Приложение установлено в этом браузере или открыто в установленном режиме.';
    update();
  }
  window.addEventListener('beforeinstallprompt', event => {
    if (installed) return;
    if (typeof event.prompt !== 'function') return;
    event.preventDefault();
    deferred = event;
    update();
  });
  window.addEventListener('appinstalled', markInstalled);
  const onMode = e => { if (e.matches) markInstalled(); };
  if (standalone?.addEventListener) standalone.addEventListener('change', onMode);
  else if (standalone?.addListener) standalone.addListener(onMode);
  async function requestPrompt() {
    if (installed || prompting) return;
    if (!deferred) {
      show('Если встроенное предложение установки недоступно, воспользуйтесь меню браузера по инструкции ниже.');
      return;
    }
    const event = deferred;
    deferred = null; // A captured browser prompt can be used once.
    prompting = true;
    show('Открываю системное предложение браузера. Подтвердите установку, если хотите.');
    try {
      await event.prompt(); // Only inside an explicit user click.
      const choice = await event.userChoice;
      if (!installed) {
        if (choice?.outcome === 'accepted') {
          show('Запрос установки принят браузером. Если приложение появилось на главном экране, откройте его. Демо-действия не переносятся между браузерами и устройствами.');
        } else {
          show('Установка не подтверждена. Можно воспользоваться меню браузера по инструкции ниже.');
        }
      }
    } catch {
      if (!installed) show('Браузер не открыл системное предложение установки. Воспользуйтесь меню браузера по инструкции ниже.');
    } finally {
      prompting = false;
      update();
    }
  }
  button.addEventListener('click', () => {
    if (installed || prompting) return;
    if (deferred && mobile) return requestPrompt();
    if (deferred) show('Чтобы установить «Совпало» на телефон, откройте ссылку ниже на телефоне. Можно также установить приложение на этом устройстве отдельной кнопкой.');
    else show('Если встроенное предложение установки недоступно, воспользуйтесь меню браузера по инструкции ниже.');
  });
  here.addEventListener('click', requestPrompt);
  close.addEventListener('click', () => {
    panel.hidden = true;
    update();
    if (!button.disabled) button.focus();
    else document.getElementById('privacyBtn')?.focus();
  });
  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw Error();
      await navigator.clipboard.writeText(url.href);
      copyState.textContent = 'Адрес скопирован. Откройте его на телефоне.';
    } catch {
      copyState.textContent = 'Не удалось скопировать автоматически. Скопируйте адрес ссылки вручную.';
    }
  });
  update();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('./sw.js?v=12',{updateViaCache:'none'}).catch(()=>{});
})();
