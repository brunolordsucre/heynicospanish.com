/* HeyNico! landing page motion. No dependencies; Rive loads lazily for the hero on big screens. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let RM = RMQ.matches;
  let STILL = root.classList.contains('still');
  const quiet = () => RM || STILL;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DESK = matchMedia('(min-width: 901px)');
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const raf = requestAnimationFrame;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const HAS_IO = 'IntersectionObserver' in window;
  const PLAY = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.2v11.6c0 .8.9 1.3 1.6.8l8.6-5.8a1 1 0 0 0 0-1.6L2.6.4C1.9-.1 1 .4 1 1.2z" fill="currentColor"/></svg>';

  const afterLoad = fn => (d.readyState === "complete" ? fn() : addEventListener("load", fn, { once: true }));

  /* Flag emoji: Windows shows them as letters (MX, ES, CO), so draw small flags there instead */
  const FLAG_RE = /\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]/g;
  const flagsOK = (() => {
    try {
      const c = d.createElement("canvas"); c.width = c.height = 24;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.textBaseline = "top"; x.font = "18px sans-serif"; x.fillText("\uD83C\uDDF2\uD83C\uDDFD", 0, 0);
      const p = x.getImageData(0, 0, 24, 24).data;
      for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 60 && Math.abs(p[i] - p[i + 1]) > 50) return true;
      return false;
    } catch (e) { return true; }
  })();
  const FL = str => flagsOK ? str : str.replace(FLAG_RE, m => {
    const cc = String.fromCharCode(m.codePointAt(0) - 0x1F1A5, m.codePointAt(2) - 0x1F1A5).toLowerCase();
    return `<i class="flg flg-${cc}" aria-hidden="true"></i>`;
  });
  if (!flagsOK) $$(".chip span, .acc-switch .fl").forEach(el => { el.innerHTML = FL(el.textContent); });

  const onView = (els, cb, opts = {}) => {
    els = els.filter(Boolean);
    if (!HAS_IO) { els.forEach(el => cb(el, true)); return null; }
    const io = new IntersectionObserver(es => es.forEach(e => cb(e.target, e.isIntersecting, e, io)), opts);
    els.forEach(el => io.observe(el));
    return io;
  };

  /* Intro: show the hero as soon as the font is in, at most 300 ms */
  const go = () => root.classList.add('ready');
  const fontsReady = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 300))]).then(() => raf(go));

  /* Reveal on scroll */
  onView($$('.rv, .sw, footer, .acc-cards, .cmp-row'), (el, vis, e, io) => {
    if (vis) { el.classList.add('in'); io && io.unobserve(el); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  /* Videos: load and play only while visible; a play button appears when autoplay is off or blocked */
  const visV = new Set();
  const loadV = v => { if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; };
  function needTap(v, on) {
    const box = v.parentElement;
    if (!v.classList.contains('lazyv') || !box) return;
    if (on && !$('.tap-play', box)) {
      const b = d.createElement('button');
      b.type = 'button'; b.className = 'tap-play'; b.setAttribute('aria-label', 'Lire la vidéo'); b.innerHTML = PLAY;
      b.addEventListener('click', () => playV(v, true));
      box.appendChild(b);
    }
    box.classList.toggle('needs-tap', !!on);
  }
  function playV(v, force) {
    loadV(v);
    if (quiet() && !force) { needTap(v, true); return; }
    const p = v.play();
    if (p && p.catch) p.catch(() => needTap(v, true));
  }
  $$('video').forEach(v => {
    v.addEventListener('playing', () => needTap(v, false));
    v.addEventListener('pause', () => { if (quiet() && visV.has(v)) needTap(v, true); });
    v.addEventListener('click', () => (v.paused ? playV(v, true) : v.pause()));
  });
  onView($$('video.lazyv'), (v, vis) => {
    if (vis) { visV.add(v); afterLoad(() => { if (visV.has(v)) playV(v); }); }
    else { visV.delete(v); if (!v.paused) v.pause(); }
  }, { threshold: 0.35 });
  onView($$('video[data-poster]'), (v, vis, e, io) => {
    if (!vis) return; v.poster = v.dataset.poster; io && io.unobserve(v);
  }, { rootMargin: '900px 0px' });

  /* Scroll: progress, nav, hero parallax, story. Measure once, then only do arithmetic per frame. */
  const prog = $('.progress'), nav = $('.nav'), scene = $('.hero-bg .scene');
  const story = $('#story'), steps = $$('.sstep'), svids = $$('.stage-box video'), snicos = $$('.snico'), sdots = $$('.dots i'), rail = $('#railFill');
  let lastY = scrollY, ticking = false, docH = 0, vh = innerHeight, storyTop = 0, storyH = 1, stepTops = [];
  function measure() {
    vh = innerHeight; docH = root.scrollHeight;
    const sy = scrollY;
    if (story) { const r = story.getBoundingClientRect(); storyTop = r.top + sy; storyH = r.height || 1; }
    stepTops = steps.map(s => s.getBoundingClientRect().top + sy);
  }
  function onScroll() {
    ticking = false;
    const y = scrollY, h = docH - vh;
    prog.style.setProperty('--p', h > 0 ? clamp(y / h, 0, 1).toFixed(4) : 0);
    root.classList.toggle('scrolled', y > 40);
    if (y > 700 && y > lastY + 6) nav.classList.add('hide');
    else if (y < lastY - 6 || y < 700) nav.classList.remove('hide');
    lastY = y;
    if (!quiet() && scene && y < vh * 1.3) scene.style.setProperty('--py', (y * 0.22).toFixed(1) + 'px');
    storyUpdate(y);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; raf(onScroll); } }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('hide'));

  /* Active nav link */
  const links = $$('.nav a.l');
  onView(links.map(a => $(a.getAttribute('href'))), (sec, vis) => {
    if (vis) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + sec.id));
  }, { rootMargin: '-45% 0px -50% 0px' });

  /* Hero: pointer parallax and phone tilt (mouse only) */
  const hero = $('.hero'), stage = $('#stage'), heroPhone = $('.hero-phone');
  let heroVisible = true;
  onView([hero], (el, vis) => { heroVisible = vis; if (vis) wakeNico(); else napNico(true); });
  if (FINE) {
    let tx = 0, ty = 0, cx = 0, cy = 0, looping = false, pt = 0, wokeAt = 0;
    const depthEls = $$('[data-depth]', stage);
    const apply = () => {
      depthEls.forEach(el => {
        const k = +el.dataset.depth * 1.6;
        el.style.translate = `${(cx * k).toFixed(2)}px ${(cy * k).toFixed(2)}px`;
      });
      if (scene) scene.style.setProperty('--px', (-cx * 18).toFixed(2) + 'px');
      const ang = Math.hypot(cx, cy) * 14;
      heroPhone.style.rotate = ang > 0.05 ? `${(-cy).toFixed(3)} ${cx.toFixed(3)} 0 ${ang.toFixed(2)}deg` : 'none';
    };
    const loop = now => {
      const e = 1 - Math.pow(0.92, clamp((now - pt) / 16.667, 0, 4)); pt = now;
      cx += (tx - cx) * e; cy += (ty - cy) * e;
      apply();
      if (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) raf(loop); else looping = false;
    };
    const kick = () => { if (!looping) { looping = true; pt = performance.now(); raf(loop); } };
    hero.addEventListener('pointermove', e => {
      if (quiet()) return;
      const r = hero.getBoundingClientRect();
      if (!awake || performance.now() - wokeAt > 1000) { wokeAt = performance.now(); wakeNico(); }
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
    root.addEventListener('motionchange', () => { if (quiet()) { tx = 0; ty = 0; kick(); } });
  }

  /* Hero bubble: greetings in the three accents */
  const greet = [['👋', '¡Hola!'], ['🇲🇽', '¿Qué onda?'], ['🇪🇸', '¿Qué tal?'], ['🇨🇴', '¿Qué más?']];
  const bubble = $('.bubble'), bt = $('#bubbleTxt'), bf = $('#bubbleFlag');
  let gi = 0;
  function setBubble(pair) {
    bubble.classList.remove('swap'); void bubble.offsetWidth;
    bf.innerHTML = FL(pair[0]); bt.textContent = pair[1];
    bubble.classList.add('swap');
  }
  setInterval(() => { if (!quiet() && !d.hidden && heroVisible) { gi = (gi + 1) % greet.length; setBubble(greet[gi]); } }, 2600);

  /* Rive Nico: big screens with a good connection only; everyone else keeps the CSS two-pose wave */
  const nicoBox = $('#nico'), nicoCanvas = $('#nicoCanvas');
  let rive = null, vmi = null, riveRequested = false;
  function rivePlay(on) { try { if (rive) on ? rive.play() : rive.pause(); } catch (e) {} }
  /* Calm Nico: after the greeting he rests (Rive paused, about 0% CPU) and wakes up when the mouse moves over the hero */
  let napT = 0, restT = 0, awake = false, demo = null;
  function napNico(now) {
    clearTimeout(napT); clearTimeout(restT); awake = false;
    if (demo) demo.value = false;
    if (now === true || !demo) rivePlay(false); else restT = setTimeout(() => { if (!awake) rivePlay(false); }, 1600);
  }
  function wakeNico() {
    if (!rive || quiet() || !heroVisible) return;
    clearTimeout(restT);
    if (!awake) { awake = true; if (demo) demo.value = true; rivePlay(true); }
    clearTimeout(napT); napT = setTimeout(napNico, 9000);
  }
  function initRive() {
    const R = window.rive; if (!R || !nicoCanvas) return;
    try {
      R.RuntimeLoader.setWasmUrl('/r/rive.wasm');
      try { R.Rive.suppressDeprecationWarnings = ['state-machines-param']; } catch (e) {}
      rive = new R.Rive({
        src: '/r/nico.riv', canvas: nicoCanvas, artboard: 'NicoAcenoDuasPoses', stateMachines: 'NicoAcenoController',
        autoplay: true, autoBind: false,
        layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.BottomCenter }),
        onLoad() {
          rive.resizeDrawingSurfaceToCanvas();
          try {
            const vm = rive.viewModelByName && rive.viewModelByName('NicoAcenoVM');
            vmi = vm ? ((vm.instanceByName && vm.instanceByName('Default')) || vm.defaultInstance()) : null;
            if (vmi) {
              rive.bindViewModelInstance(vmi);
              demo = vmi.boolean('playDemo'); if (demo) demo.value = true;
              const b = vmi.boolean('greetOnEntry'); if (b) b.value = true;
            }
          } catch (e) { /* keep the animation without data binding */ }
          nicoBox.classList.add('live');
          window.__nico = { ok: true, vmi: !!vmi };
          rivePlay(false); wakeNico();
        },
        onLoadError() { window.__nico = { ok: false }; nicoCanvas.remove(); }
      });
    } catch (e) { window.__nico = { ok: false, err: String(e) }; }
  }
  function loadRive() {
    if (riveRequested || quiet()) return;
    const c = navigator.connection;
    const bigScreen = matchMedia('(min-width: 900px)').matches;
    const goodNet = !c || (!c.saveData && (!c.effectiveType || c.effectiveType === '4g'));
    if (!bigScreen || !goodNet || (navigator.hardwareConcurrency || 4) < 4) return;
    riveRequested = true;
    const s = d.createElement('script'); s.src = '/r/rive.js'; s.async = true; s.onload = initRive;
    d.head.appendChild(s);
  }
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1200));
  if (d.readyState === 'complete') idle(loadRive, { timeout: 2500 });
  else addEventListener('load', () => idle(loadRive, { timeout: 2500 }));

  function pokeNico() {
    wakeNico();
    try { const t = vmi && vmi.trigger('homeTap'); if (t) t.trigger(); } catch (e) {}
    gi = 0; setBubble(greet[0]);
    const r = nicoBox.getBoundingClientRect();
    burst(r.left + r.width * 0.5, r.top + r.height * 0.25, { n: 46, speed: 9, angle: -90, spread: 160 });
    if (!rive && !quiet()) {
      nicoBox.classList.remove('hi'); void nicoBox.offsetWidth; nicoBox.classList.add('hi');
      clearTimeout(pokeNico.t); pokeNico.t = setTimeout(() => nicoBox.classList.remove('hi'), 1300);
      nicoBox.animate([{ translate: '0 0' }, { translate: '0 -18px' }, { translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
  }
  nicoBox.addEventListener('click', pokeNico);
  nicoBox.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pokeNico(); } });

  /* Marquee */
  const MQ = [
    ['☕ Un café, por favor', '🇲🇽 ¿Qué onda?', '🚇 ¿Dónde está el metro?', '🇪🇸 ¡Qué guay!', '🤝 Mucho gusto', '🇨🇴 ¡Qué chévere!', '🧾 La cuenta, por favor', '🌮 ¿Qué me recomienda?'],
    ['¿Cuánto cuesta?', '¡Lo lograste!', '¿Para llevar o para aquí?', '¡Eso es!', '¿De dónde eres?', 'Quiero un té, por favor', '¡Buen provecho!', '¿A qué te dedicas?']
  ];
  $$('.mq-t').forEach(t => {
    const one = MQ[+t.dataset.row].concat(MQ[+t.dataset.row]).map(s => `<span>${FL(s)}</span>`).join('');
    t.innerHTML = one + one;
  });

  /* Speech preview (device voice) */
  const synth = window.speechSynthesis;
  let voices = [], curU = null, talking = null;
  const loadVoices = () => { try { voices = synth.getVoices() || []; } catch (e) { voices = []; } };
  if (synth) { loadVoices(); if ('onvoiceschanged' in synth) synth.onvoiceschanged = loadVoices; }
  const VL = v => (v.lang || '').toLowerCase().replace('_', '-');
  function pickVoice(lang) {
    const l = lang.toLowerCase();
    return voices.find(v => VL(v) === l)
      || (l !== 'es-es' && voices.find(v => /^es-(mx|us|419|co|ar|cl|pe)/.test(VL(v))))
      || voices.find(v => VL(v).startsWith('es'));
  }
  function speak(text, lang, btn) {
    if (!synth || !window.SpeechSynthesisUtterance) {
      btn && btn.animate([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '0' }], { duration: 300 });
      return;
    }
    const start = () => {
      if (talking) talking.classList.remove('talking');
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = 0.88;
      const v = pickVoice(lang); if (v) u.voice = v;
      curU = u; talking = btn; btn && btn.classList.add('talking');
      u.onend = u.onerror = () => { btn && btn.classList.remove('talking'); if (talking === btn) talking = null; if (curU === u) curU = null; };
      synth.speak(u);
    };
    if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(start, 60); } else start();
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('.say');
    if (!b || !b.dataset.say) return;
    speak(b.dataset.say, ACC[acc].lang, b);
  });

  /* Accent switcher (ARIA tabs with roving focus) */
  const ACC = { mx: { name: 'Mexique', flag: '🇲🇽', lang: 'es-MX' }, es: { name: 'Espagne', flag: '🇪🇸', lang: 'es-ES' }, co: { name: 'Colombie', flag: '🇨🇴', lang: 'es-CO' } };
  const KEYS = ['mx', 'es', 'co'];
  const WORDS = [
    { en: "Quoi de neuf ?", tb: '¿Cómo está usted?', mx: '¿Qué onda?', es: '¿Qué tal?', co: '¿Qué más?' },
    { en: 'Trop bien !', tb: '¡Qué bueno!', mx: '¡Qué padre!', es: '¡Qué guay!', co: '¡Qué chévere!' },
    { en: 'Le fric', tb: 'el dinero', mx: 'la lana', es: 'la pasta', co: 'la plata' },
    { en: 'Le boulot', tb: 'el trabajo', mx: 'la chamba', es: 'el curro', co: 'el camello' },
    { en: 'Mon pote', tb: 'amigo', mx: 'güey', es: 'tío', co: 'parce' },
    { en: 'Le gamin', tb: 'el niño', mx: 'el chamaco', es: 'el crío', co: 'el pelado' }
  ];
  let acc = 'mx', accUser = false, accVisible = false;
  const accSec = $('#accents'), sw = $('.acc-switch'), thumb = $('.thumb', sw), cardsBox = $('#accCards');
  cardsBox.innerHTML = WORDS.map((w, i) =>
    `<article class="acard" style="--i:${i}"><span class="en">${w.en}</span><s><span class="sr">Dans les manuels : </span>${w.tb}</s><b class="word" lang="es">${w.mx}</b><button class="say" type="button" data-say="${w.mx}" aria-label="Écouter : ${w.mx}">${PLAY}</button></article>`
  ).join('');
  function moveThumb() {
    const b = $(`button[data-acc="${acc}"]`, sw);
    thumb.style.width = b.offsetWidth + 'px';
    thumb.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  function setAcc(a, byUser) {
    if (byUser) { accUser = true; cardsBox.setAttribute('aria-live', 'polite'); }
    if (a === acc) return;
    acc = a; accSec.dataset.acc = a;
    $$('button[data-acc]', sw).forEach(b => {
      const on = b.dataset.acc === a;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    cardsBox.setAttribute('aria-labelledby', 'acc-' + a);
    moveThumb();
    $$('.acard', cardsBox).forEach((c, i) => {
      const w = $('.word', c), btn = $('.say', c), txt = WORDS[i][a];
      w.classList.remove('flip'); void w.offsetWidth;
      w.textContent = txt; if (!quiet()) w.classList.add('flip');
      btn.dataset.say = txt; btn.setAttribute('aria-label', 'Écouter : ' + txt);
    });
    $('#accName').textContent = ACC[a].name;
    renderBook(curTab, true);
  }
  sw.addEventListener('click', e => { const b = e.target.closest('button[data-acc]'); if (b) setAcc(b.dataset.acc, true); });
  sw.addEventListener('keydown', e => {
    const i = KEYS.indexOf(acc);
    const map = { ArrowRight: i + 1, ArrowLeft: i + 2, Home: 0, End: 2 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = KEYS[map[e.key] % 3];
    setAcc(n, true); $(`button[data-acc="${n}"]`, sw).focus();
  });
  ['focusin', 'pointerdown'].forEach(t => accSec.addEventListener(t, () => { accUser = true; }));
  if (FINE) cardsBox.addEventListener('pointerenter', () => { accUser = true; });
  onView([accSec], (el, vis) => { accVisible = vis; }, { threshold: 0.3 });
  setInterval(() => {
    if (quiet() || accUser || !accVisible || d.hidden) return;
    setAcc(KEYS[(KEYS.indexOf(acc) + 1) % 3]);
  }, 3400);

  /* Count-up stats */
  const counters = $$('[data-count]');
  onView([$('.stat-grid')], (el, vis, e, io) => {
    if (!vis) return; io && io.unobserve(el);
    if (quiet()) return;
    counters.forEach((c, k) => {
      const to = +c.dataset.count, dur = 1500 + k * 120, t0 = performance.now();
      c.textContent = '0';
      const step = t => { const p = clamp((t - t0) / dur, 0, 1); c.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) raf(step); };
      raf(step);
    });
  }, { threshold: 0 });

  /* Tilt and magnetic (mouse only) */
  if (FINE) {
    $$('[data-tilt]').forEach(el => {
      el.parentElement.style.perspective = '1100px';
      el.addEventListener('pointermove', e => {
        if (quiet()) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        const ang = Math.hypot(x, y) * 16;
        el.style.transition = 'rotate .25s ease-out, box-shadow .4s';
        el.style.rotate = ang > 0.05 ? `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${ang.toFixed(2)}deg` : 'none';
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'rotate .8s cubic-bezier(.22,1,.36,1), box-shadow .4s'; el.style.rotate = 'none'; });
    });
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (quiet()) return;
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.38).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* How it works: sticky phone story */
  let storyIdx = -1, storyVisible = false;
  function setStory(i) {
    storyIdx = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
    snicos.forEach((s, k) => s.classList.toggle('on', k === i));
    sdots.forEach((s, k) => s.classList.toggle('on', k === i));
    svids.forEach((v, k) => {
      if (k === i) {
        v.classList.add('on');
        if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster;
        if (storyVisible) { loadV(v); if (!quiet()) { try { v.currentTime = 0; } catch (e) {} playV(v); } }
      } else { v.classList.remove('on'); if (!v.paused) v.pause(); }
    });
    if (storyVisible && svids[i + 1]) loadV(svids[i + 1]);
  }
  function storyUpdate(y = scrollY) {
    if (!story || !DESK.matches || !stepTops.length) return;
    const mid = y + vh * 0.55;
    let idx = 0;
    stepTops.forEach((t, i) => { if (t < mid) idx = i; });
    rail.style.setProperty('--rp', clamp((mid - storyTop) / storyH, 0, 1).toFixed(4));
    if (idx !== storyIdx) setStory(idx);
  }
  onView([$('.story-stage')], (el, vis) => {
    storyVisible = vis && DESK.matches;
    const v = svids[storyIdx];
    if (!v) return;
    if (storyVisible) { loadV(v); if (!quiet()) playV(v); if (svids[storyIdx + 1]) loadV(svids[storyIdx + 1]); }
    else if (!v.paused) v.pause();
  }, { threshold: 0.2 });
  onView(steps, (el, vis) => { if (!DESK.matches && vis) el.classList.add('on'); }, { threshold: 0.35 });

  /* Inside the app: feature list drives the phone screen */
  const feats = $$('.feat'), scr = $('#insideScr'), insideEl = $('.inside');
  const ALT = {
    home: 'Accueil de HeyNico : ¡Hola!, Your First Order, objectif quotidien et jours d’étude de la semaine',
    journey: 'Carte du parcours avec la leçon Your First Order au Corner Café',
    drinks: 'Leçon : Explore the drinks, café, té, agua et jugo avec des boutons audio',
    accent: 'Choisis ton accent : espagnol du Mexique, de Colombie ou d’Espagne',
    topics: 'Choisis 5 thèmes dont tu aimes parler, du voyage à l’humour',
    phrases: '¡Bien hecho! Your phrases : Quiero un café, por favor et d’autres phrases'
  };
  const CYCLE = 4500;
  let fi = 0, fTimer = null, insideVisible = false, fPausedUntil = 0, focusInside = false;
  function showFeat(i, user) {
    fi = i;
    const f = feats[i], name = f.dataset.img;
    feats.forEach(x => { const on = x === f; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); x.classList.remove('run'); });
    f.style.setProperty('--cycle', CYCLE + 'ms');
    let img = $(`img[data-n="${name}"]`, scr);
    const reveal = () => $$('img', scr).forEach(x => x.classList.toggle('on', x === img));
    if (!img) {
      img = new Image(); img.alt = ALT[name] || ''; img.dataset.n = name; img.width = 384; img.height = 800; img.decoding = 'async';
      img.src = `/a/s/${name}.webp`; scr.appendChild(img);
      (img.decode ? img.decode() : Promise.resolve()).then(reveal, reveal);
    } else reveal();
    if (user) fPausedUntil = Date.now() + 12000;
    schedule();
  }
  function schedule() {
    clearTimeout(fTimer);
    feats.forEach(x => x.classList.remove('run'));
    if (quiet() || !insideVisible || focusInside) return;
    const wait = Math.max(0, fPausedUntil - Date.now());
    if (wait) { fTimer = setTimeout(schedule, wait); return; }
    const f = feats[fi]; void f.offsetWidth; f.classList.add('run');
    fTimer = setTimeout(() => showFeat((fi + 1) % feats.length), CYCLE);
  }
  feats.forEach((f, i) => {
    f.addEventListener('click', () => showFeat(i, true));
    f.addEventListener('focus', () => { if (fi !== i) showFeat(i, true); });
    if (FINE) f.addEventListener('mouseenter', () => { if (fi !== i) showFeat(i, true); else fPausedUntil = Date.now() + 12000; });
  });
  insideEl.addEventListener('focusin', () => { focusInside = true; schedule(); });
  insideEl.addEventListener('focusout', e => {
    if (insideEl.contains(e.relatedTarget)) return;
    focusInside = false; fPausedUntil = Date.now() + 8000; schedule();
  });
  onView([insideEl], (el, vis) => { insideVisible = vis; schedule(); }, { threshold: 0.35 });
  onView([insideEl], (el, vis, e, io) => {
    if (!vis) return; io && io.unobserve(el);
    Object.keys(ALT).forEach(n => { const im = new Image(); im.src = `/a/s/${n}.webp`; });
  }, { rootMargin: '900px 0px' });

  /* Phrasebook (ARIA tabs) */
  const BOOK = {
    'Au café': [['Un café, por favor.', 'Un café, s’il te plaît.'], ['¿Para llevar o para aquí?', 'À emporter ou sur place ?'], ['¿Me trae la cuenta, por favor?', 'Pourrais-tu m’apporter l’addition, s’il te plaît ?']],
    'Se déplacer': [['¿Dónde está el metro?', 'Où est le métro ?'], ['¿Cómo llego al centro?', 'Comment aller au centre-ville ?'], ['¿Está lejos de aquí?', 'C’est loin d’ici ?']],
    'À l’hôtel': [[{ mx: 'Tengo una reservación.', es: 'Tengo una reserva.', co: 'Tengo una reserva.' }, 'J’ai une réservation.'], ['¿Incluye el desayuno?', 'Le petit-déjeuner est-il compris ?'], ['¿A qué hora es la salida?', 'À quelle heure faut-il libérer la chambre ?']],
    'Faire les magasins': [['¿Cuánto cuesta?', 'Combien ça coûte ?'], ['¿Aceptan tarjeta?', 'Acceptez-vous les cartes ?'], ['Solo estoy viendo, gracias.', "Je regarde seulement, merci."]],
    'Faire des rencontres': [['Mucho gusto.', 'Enchanté.'], ['¿De dónde eres?', 'D’où viens-tu ?'], ['¿A qué te dedicas?', 'Que fais-tu dans la vie ?']],
    'Argot': [[{ mx: '¿Qué onda?', es: '¿Qué pasa?', co: '¿Quiubo?' }, "Quoi de neuf ?"], [{ mx: '¡Qué padre!', es: '¡Qué guay!', co: '¡Qué chévere!' }, 'Trop bien !'], [{ mx: 'Está chido.', es: 'Mola mucho.', co: 'Está bacano.' }, "C’est cool."]]
  };
  const NAMES = Object.keys(BOOK);
  const tabs = $('#tabs'), book = $('#book'), ind = $('.tab-ind', tabs);
  let curTab = NAMES[0];
  NAMES.forEach((k, i) => {
    const b = d.createElement('button');
    b.className = 'tab'; b.type = 'button'; b.id = 'ptab-' + i; b.textContent = k;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'book');
    b.addEventListener('click', () => renderBook(k));
    tabs.appendChild(b);
  });
  tabs.addEventListener('keydown', e => {
    const i = NAMES.indexOf(curTab), n = NAMES.length;
    const map = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const k = NAMES[map[e.key] % n];
    renderBook(k); $('#ptab-' + NAMES.indexOf(k)).focus();
  });
  function moveInd() {
    const b = $('#ptab-' + NAMES.indexOf(curTab));
    if (!b) return;
    ind.style.width = b.offsetWidth + 'px'; ind.style.height = b.offsetHeight + 'px';
    ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
  }
  function renderBook(name, soft) {
    curTab = name;
    $$('.tab', tabs).forEach(b => { const on = b.textContent === name; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    book.setAttribute('aria-labelledby', 'ptab-' + NAMES.indexOf(name));
    moveInd();
    book.innerHTML = BOOK[name].map(([es, en], i) => {
      const varies = typeof es === 'object', txt = varies ? es[acc] : es;
      return `<div class="row" style="--i:${soft ? 0 : i}"><button class="say" type="button" data-say="${txt}" aria-label="Écouter : ${txt}">${PLAY}</button><div><b lang="es">${txt}</b><span>${en}</span></div>${varies ? `<em class="acc">${FL(ACC[acc].flag)} ${ACC[acc].name}</em>` : ''}</div>`;
    }).join('')
      + `<a class="more" href="#get">Start learning with Nico in the app <span aria-hidden="true">→</span></a>`;
  }
  renderBook(curTab);

  /* Papel picado garland */
  const picado = $('#picado');
  const PC = ['#C8202A', '#F9B200', '#2E9D62', '#E86FA5', '#F28C28', '#2456B5', '#8E44AD'];
  function flagPath() {
    const w = 46, h = 58; let p = `M0 0H${w}V${h - 6}`;
    for (let x = w; x > 0; x -= w / 8) p += `L${(x - w / 16).toFixed(1)} ${h}L${(x - w / 8).toFixed(1)} ${h - 6}`;
    return p + 'Z M23 14l7 9-7 9-7-9z M12 38a3.5 3.5 0 1 0 .1 0z M34 38a3.5 3.5 0 1 0 .1 0z M23 40l4 6h-8z M8 9h4v4H8z M34 9h4v4h-4z';
  }
  function buildPicado() {
    if (!picado) return;
    const W = picado.clientWidth || innerWidth, n = Math.max(6, Math.round(W / 68)), sag = Math.min(40, W / 30);
    const yAt = x => 8 + sag * 4 * (x / W) * (1 - x / W);
    const fp = flagPath();
    let g = `<path d="M0 8 Q ${W / 2} ${8 + sag * 2} ${W} 8" fill="none" stroke="#9E7B5A" stroke-width="1.5"/>`;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W / n - 23, y = yAt(x + 23);
      g += `<g transform="translate(${x.toFixed(1)} ${(y - 1).toFixed(1)})"><path class="flag-p" d="${fp}" fill="${PC[i % PC.length]}" fill-rule="evenodd" opacity=".92" style="animation-delay:${(-i * 0.37).toFixed(2)}s"/></g>`;
    }
    picado.innerHTML = `<svg width="${W}" height="120" viewBox="0 0 ${W} 120">${g}</svg>`;
  }
  buildPicado();

  /* Confetti: the canvas exists only while confetti is falling */
  const CC = ['#C8202A', '#F9B200', '#2E9D62', '#E86FA5', '#F28C28', '#2456B5', '#FFFFFF'];
  let fx = null, ctx = null, parts = [], fxOn = false, dpr = 1, lastT = 0;
  function sizeFx() { if (!fx) return; dpr = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; }
  function burst(x, y, o = {}) {
    if (quiet()) return;
    if (!fx) {
      fx = d.createElement('canvas');
      fx.setAttribute('aria-hidden', 'true');
      fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150';
      d.body.appendChild(fx); ctx = fx.getContext('2d'); sizeFx();
    }
    const n = o.n || 90, sp = o.speed || 12, a0 = (o.angle ?? -90) * Math.PI / 180, spr = (o.spread ?? 70) * Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - 0.5) * spr, v = sp * (0.55 + Math.random() * 0.75);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35, c: CC[i % CC.length], t: 0, s: Math.random() < 0.25 });
    }
    if (!fxOn) { fxOn = true; lastT = performance.now(); raf(tick); }
  }
  /* Time-based, so confetti falls at the same speed on 60 Hz and 120 Hz screens */
  function tick(now) {
    if (!fx) { fxOn = false; return; }
    const k = clamp((now - lastT) / 16.667, 0, 4); lastT = now;
    const damp = Math.pow(0.985, k);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = quiet() ? [] : parts.filter(p => p.y < innerHeight + 30 && p.t < 260);
    for (const p of parts) {
      p.t += k; p.vx *= damp; p.vy = p.vy * damp + 0.28 * k; p.x += (p.vx + Math.sin(p.t / 9) * 0.6) * k; p.y += p.vy * k; p.r += p.vr * k;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t / 6));
      ctx.globalAlpha = p.t > 200 ? (260 - p.t) / 60 : 1;
      ctx.fillStyle = p.c;
      if (p.s) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 6.3); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length) raf(tick);
    else { fxOn = false; fx.remove(); fx = null; ctx = null; }
  }
  const cta = $('#get');
  onView([cta], (el, vis, e, io) => {
    if (!vis) return; io && io.unobserve(el);
    setTimeout(() => {
      const r = cta.getBoundingClientRect(), y = Math.min(innerHeight, r.bottom) - 40;
      burst(r.left + 20, y, { n: 110, speed: 17, angle: -62, spread: 40 });
      burst(r.right - 20, y, { n: 110, speed: 17, angle: -118, spread: 40 });
    }, 350);
  }, { threshold: 0.45 });
  const fb = $('#finalBadge');
  let lastBurst = 0;
  const badgeBurst = () => {
    if (Date.now() - lastBurst < 1400) return; lastBurst = Date.now();
    const r = fb.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, { n: 50, speed: 10, angle: -90, spread: 120 });
  };
  if (FINE) fb.addEventListener('mouseenter', badgeBurst);
  fb.addEventListener('focus', badgeBurst);

  /* FAQ: smooth open and close */
  $$('.qa details').forEach(dt => {
    const sm = $('summary', dt), ans = $('.ans', dt);
    let anim = null;
    sm.addEventListener('click', e => {
      if (quiet() || !ans.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      const ease = 'cubic-bezier(.22,1,.36,1)';
      if (dt.open) {
        anim = ans.animate([{ height: ans.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: ease });
        anim.onfinish = () => { dt.open = false; anim = null; };
      } else {
        dt.open = true;
        anim = ans.animate([{ height: '0px', opacity: 0 }, { height: ans.offsetHeight + 'px', opacity: 1 }], { duration: 420, easing: ease });
        anim.onfinish = () => { anim = null; };
      }
    });
  });

  /* Pause CSS loops in sections that are off screen */
  onView($$('.hero, .mq-wrap, .accents, .how, .inside-sec, .compare, .cta, .faq-sec, footer'), (el, vis) => {
    el.classList.toggle('is-off', !vis);
  }, { rootMargin: '120px 0px' });

  /* Pause / play all motion (WCAG 2.2.2). Remembered on this device. */
  const mt = $('#motionToggle');
  function applyQuiet() {
    const q = quiet();
    root.classList.toggle('still', STILL);
    if (mt) mt.setAttribute('aria-pressed', String(STILL));
    if (q) {
      $$('video').forEach(v => { if (!v.paused) v.pause(); if (visV.has(v)) needTap(v, true); });
      napNico(true);
    } else {
      visV.forEach(v => playV(v));
      const sv = svids[storyIdx]; if (storyVisible && sv) playV(sv);
      if (rive) wakeNico(); else if (d.readyState === 'complete') idle(loadRive, { timeout: 1500 });
    }
    schedule();
    root.dispatchEvent(new Event('motionchange'));
  }
  if (mt) mt.addEventListener('click', () => {
    STILL = !STILL;
    try { localStorage.setItem('hn-still', STILL ? '1' : '0'); } catch (e) {}
    applyQuiet();
  });
  const onRM = () => { RM = RMQ.matches; applyQuiet(); };
  RMQ.addEventListener ? RMQ.addEventListener('change', onRM) : RMQ.addListener && RMQ.addListener(onRM);
  applyQuiet();

  /* Layout-dependent bits. iOS fires resize when the address bar moves: ignore height-only changes. */
  let rz, lastW = innerWidth;
  function relayout() {
    const wChanged = innerWidth !== lastW; lastW = innerWidth;
    measure(); sizeFx();
    if (wChanged) { moveThumb(); moveInd(); buildPicado(); if (rive) rive.resizeDrawingSurfaceToCanvas(); }
    storyUpdate();
  }
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relayout, 150); });
  if ('ResizeObserver' in window) {
    let pend = false;
    new ResizeObserver(() => { if (pend) return; pend = true; raf(() => { pend = false; measure(); storyUpdate(); }); }).observe(d.body);
  }
  fontsReady.then(() => { moveThumb(); moveInd(); measure(); storyUpdate(); });
  addEventListener('load', () => { measure(); storyUpdate(); });
  moveThumb(); moveInd(); measure();
  if (DESK.matches) setStory(0);
  DESK.addEventListener && DESK.addEventListener('change', () => { storyIdx = -1; measure(); storyUpdate(); });
  onScroll();
})();
