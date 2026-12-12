// Landing page: sends signed-in users to the app, picks the visitor's system, runs the demo card.
(function () {
  const el = (id) => document.getElementById(id);

  try {
    if (localStorage.getItem('vocapeek:user') && !location.hash) location.replace('/app');
  } catch { /* storage blocked: stay on the landing */ }

  const ua = navigator.userAgent;
  const mobile = /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const os = mobile ? 'web' : /Windows/i.test(ua) ? 'win' : /Macintosh|Mac OS X/i.test(ua) ? 'mac' : 'web';

  function selectTab(name) {
    document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.dataset.panel !== name; });
  }

  function macChip() {
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
      if (/Apple M\d/i.test(renderer)) return 'mac-arm64';
      if (/Intel/i.test(renderer)) return 'mac-x64';
    } catch { /* no WebGL */ }
    return null;
  }

  function setupDownload() {
    document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.tab)));
    selectTab(os);
    const labels = { mac: 'Скачать для Mac', win: 'Скачать для Windows' };
    if (labels[os]) {
      el('heroDownload').textContent = labels[os];
      el('finalDownload').textContent = labels[os];
    }
    if (os === 'mac') {
      const chip = macChip();
      const pick = chip && document.querySelector(`[data-dl="${chip}"]`);
      if (pick) pick.classList.add('recommended');
    }
    if (os === 'web') {
      el('heroDownload').textContent = 'Открыть в браузере';
      el('heroDownload').href = '/app';
      el('heroDownload').nextElementSibling.textContent = 'Программа для компьютера';
      el('heroDownload').nextElementSibling.href = '#download';
      el('heroHint').textContent = 'На телефоне работает в браузере. Программа для Mac и Windows — тоже бесплатно.';
    }
    el('copyXattr').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(el('xattrCmd').textContent);
        el('copyXattr').textContent = 'Скопировано';
      } catch { el('copyXattr').textContent = 'Выделите и скопируйте вручную'; }
    });
  }

  const WORDS = [
    { word: 'la casa', tr: 'дом', lang: 'es-ES', pair: 'Испанский → русский' },
    { word: 'time', tr: 'время, раз', lang: 'en-US', pair: 'Английский → русский' },
    { word: '猫（ねこ）', say: '猫', tr: 'кошка', lang: 'ja-JP', pair: 'Японский → русский', learned: true },
    { word: 'gracias', tr: 'спасибо', lang: 'es-ES', pair: 'Испанский → русский' },
    { word: 'world', tr: 'мир', lang: 'en-US', pair: 'Английский → русский' },
    { word: '友達（ともだち）', say: '友達', tr: 'друг', lang: 'ja-JP', pair: 'Японский → русский' },
    { word: 'дом', tr: 'la casa', lang: 'ru-RU', pair: 'Русский → испанский', learned: true },
    { word: 'la mañana', tr: 'утро, завтра', lang: 'es-ES', pair: 'Испанский → русский' },
  ];
  const WORD_MS = 2200;
  const TR_MS = 2600;
  const GAP_MS = 900;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let current = WORDS[0];

  function animateProgress(ms) {
    const bar = el('dcProgress');
    bar.style.transition = 'none';
    bar.style.width = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transition = `width ${ms}ms linear`;
      bar.style.width = '100%';
    }));
  }

  async function runDemo() {
    const card = el('demoCard');
    const caption = el('dcCaption');
    for (let i = 0; ; i = (i + 1) % WORDS.length) {
      current = WORDS[i];
      el('dcWord').textContent = current.word;
      el('dcTr').textContent = current.tr;
      caption.textContent = current.pair;
      card.className = 'demo-card visible';
      animateProgress(WORD_MS + TR_MS);
      await wait(WORD_MS);
      card.classList.add('revealed');
      await wait(TR_MS - (current.learned ? 900 : 0));
      if (current.learned) {
        card.classList.add('ticked');
        caption.textContent = 'Знаю! → следующее слово';
        await wait(900);
      }
      card.className = 'demo-card';
      await wait(GAP_MS);
    }
  }

  function speak() {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(current.say || current.word);
    u.lang = current.lang;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function setupChrome() {
    const nav = document.querySelector('.nav');
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const tick = () => { el('clock').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); };
    tick();
    setInterval(tick, 30000);
    el('dcSay').addEventListener('click', speak);
  }

  setupDownload();
  setupChrome();
  runDemo();
}());
