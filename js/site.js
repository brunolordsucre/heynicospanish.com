/* HeyNico! landing page motion. No dependencies; Rive loads lazily for the hero. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DESK = matchMedia('(min-width: 901px)');
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const raf = requestAnimationFrame;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const HAS_IO = 'IntersectionObserver' in window;
  const PLAY = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.2v11.6c0 .8.9 1.3 1.6.8l8.6-5.8a1 1 0 0 0 0-1.6L2.6.4C1.9-.1 1 .4 1 1.2z" fill="currentColor"/></svg>';

  const onView = (els, cb, opts = {}) => {
    if (!HAS_IO) { els.forEach(el => cb(el, true)); return null; }
    const io = new IntersectionObserver(es => es.forEach(e => cb(e.target, e.isIntersecting, e, io)), opts);
    els.forEach(el => el && io.observe(el));
    return io;
  };

  /* Intro */
  const go = () => root.classList.add('ready');
  const fontsReady = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 800))]).then(() => raf(() => raf(go)));

  /* Reveal on scroll */
  const revealEls = $$('.rv, .sw, footer, .acc-cards, .cmp-row');
  onView(revealEls, (el, vis, e, io) => {
    if (vis) { el.classList.add('in'); io && io.unobserve(el); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  /* Videos: load and play only while visible */
  const loadV = v => { if (!v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; } };
  const playV = v => { loadV(v); const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  onView($$('video.lazyv'), (v, vis) => {
    if (vis) { if (RM) loadV(v); else playV(v); }
    else if (!v.paused) v.pause();
  }, { threshold: 0.35 });
  $$('video').forEach(v => v.addEventListener('click', () => (v.paused ? playV(v) : v.pause())));
  onView($$('video[data-poster]'), (v, vis, e, io) => {
    if (!vis) return; v.poster = v.dataset.poster; io && io.unobserve(v);
  }, { rootMargin: '900px 0px' });

  /* Scroll: progress, nav, hero parallax, story */
  const prog = $('.progress'), nav = $('.nav'), scene = $('.hero-bg .scene');
  let lastY = scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, h = root.scrollHeight - innerHeight;
    prog.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    root.classList.toggle('scrolled', y > 40);
    if (y > 700 && y > lastY + 6) nav.classList.add('hide');
    else if (y < lastY - 6 || y < 700) nav.classList.remove('hide');
    lastY = y;
    if (!RM && scene && y < innerHeight * 1.3) scene.style.setProperty('--py', (y * 0.22).toFixed(1) + 'px');
    storyUpdate();
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; raf(onScroll); } }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('hide'));

  /* Active nav link */
  const links = $$('.nav a.l');
  onView(links.map(a => $(a.getAttribute('href'))), (sec, vis) => {
    if (vis) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + sec.id));
  }, { rootMargin: '-45% 0px -50% 0px' });

  /* Hero: pointer parallax and phone tilt */
  const hero = $('.hero'), stage = $('#stage'), heroPhone = $('.hero-phone');
  let heroVisible = true;
  onView([hero], (el, vis) => { heroVisible = vis; rivePlay(vis); });
  if (FINE && !RM) {
    let tx = 0, ty = 0, cx = 0, cy = 0, looping = false;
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
    const loop = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      apply();
      if (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) raf(loop); else looping = false;
    };
    const kick = () => { if (!looping) { looping = true; raf(loop); } };
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
  }

  /* Hero bubble: greetings in the three accents */
  const greet = [['👋', '¡Hola!'], ['🇲🇽', '¿Qué onda?'], ['🇪🇸', '¿Qué tal?'], ['🇨🇴', '¿Qué más?']];
  const bubble = $('.bubble'), bt = $('#bubbleTxt'), bf = $('#bubbleFlag');
  let gi = 0;
  function setBubble(pair) {
    bubble.classList.remove('swap'); void bubble.offsetWidth;
    bf.textContent = pair[0]; bt.textContent = pair[1];
    bubble.classList.add('swap');
  }
  if (!RM) setInterval(() => { if (!d.hidden && heroVisible) { gi = (gi + 1) % greet.length; setBubble(greet[gi]); } }, 2600);

  /* Rive Nico (lazy). Static pose stays when motion is reduced or data saver is on. */
  const nicoBox = $('#nico'), nicoCanvas = $('#nicoCanvas');
  let rive = null, vmi = null;
  function rivePlay(on) { try { if (rive) on ? rive.play() : rive.pause(); } catch (e) {} }
  function initRive() {
    const R = window.rive; if (!R || !nicoCanvas) return;
    try {
      R.RuntimeLoader.setWasmUrl('r/rive.wasm');
      try { R.Rive.suppressDeprecationWarnings = ['state-machines-param']; } catch (e) {}
      rive = new R.Rive({
        src: 'r/nico.riv', canvas: nicoCanvas, artboard: 'NicoAcenoDuasPoses', stateMachines: 'NicoAcenoController',
        autoplay: true, autoBind: false,
        layout: new R.Layout({ fit: R.Fit.Contain, alignment: R.Alignment.BottomCenter }),
        onLoad() {
          rive.resizeDrawingSurfaceToCanvas();
          try {
            const vm = rive.viewModelByName && rive.viewModelByName('NicoAcenoVM');
            vmi = vm ? ((vm.instanceByName && vm.instanceByName('Default')) || vm.defaultInstance()) : null;
            if (vmi) {
              rive.bindViewModelInstance(vmi);
              const a = vmi.boolean('playDemo'); if (a) a.value = true;
              const b = vmi.boolean('greetOnEntry'); if (b) b.value = true;
            }
          } catch (e) { /* keep the animation without data binding */ }
          nicoBox.classList.add('live');
          window.__nico = { ok: true, vmi: !!vmi };
          if (!heroVisible) rivePlay(false);
        },
        onLoadError() { window.__nico = { ok: false }; nicoCanvas.remove(); }
      });
      addEventListener('resize', () => rive && rive.resizeDrawingSurfaceToCanvas());
    } catch (e) { window.__nico = { ok: false, err: String(e) }; }
  }
  function loadRive() {
    // Rive is an upgrade for big screens on good connections; phones keep the light CSS wave.
    const c = navigator.connection;
    const bigScreen = matchMedia('(min-width: 900px)').matches;
    const goodNet = !c || (!c.saveData && (!c.effectiveType || c.effectiveType === '4g'));
    if (RM || !bigScreen || !goodNet || (navigator.hardwareConcurrency || 4) < 4) return;
    const s = d.createElement('script'); s.src = 'r/rive.js'; s.async = true; s.onload = initRive;
    d.head.appendChild(s);
  }
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1200));
  if (d.readyState === 'complete') idle(loadRive, { timeout: 2500 });
  else addEventListener('load', () => idle(loadRive, { timeout: 2500 }));

  function pokeNico() {
    try { const t = vmi && vmi.trigger('homeTap'); if (t) t.trigger(); } catch (e) {}
    gi = 0; setBubble(greet[0]);
    const r = nicoBox.getBoundingClientRect();
    burst(r.left + r.width * 0.5, r.top + r.height * 0.25, { n: 46, speed: 9, angle: -90, spread: 160 });
    if (!rive && !RM) {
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
    const items = MQ[+t.dataset.row];
    const one = items.concat(items).map(s => `<span>${s}</span>`).join('');
    t.innerHTML = one + one;
  });

  /* Speech preview (device voice) */
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { try { voices = synth.getVoices() || []; } catch (e) { voices = []; } };
  if (synth) { loadVoices(); if ('onvoiceschanged' in synth) synth.onvoiceschanged = loadVoices; }
  const VL = v => (v.lang || '').toLowerCase().replace('_', '-');
  function pickVoice(lang) {
    const l = lang.toLowerCase();
    return voices.find(v => VL(v) === l)
      || (l !== 'es-es' && voices.find(v => /^es-(mx|us|419|co|ar|cl|pe)/.test(VL(v))))
      || voices.find(v => VL(v).startsWith('es'));
  }
  let talking = null;
  function speak(text, lang, btn) {
    if (!synth || !window.SpeechSynthesisUtterance) { btn && btn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
    synth.cancel();
    if (talking) talking.classList.remove('talking');
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.88;
    const v = pickVoice(lang); if (v) u.voice = v;
    talking = btn; btn && btn.classList.add('talking');
    u.onend = u.onerror = () => { btn && btn.classList.remove('talking'); if (talking === btn) talking = null; };
    synth.speak(u);
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('.say');
    if (!b || !b.dataset.say) return;
    speak(b.dataset.say, ACC[acc].lang, b);
  });

  /* Accent switcher */
  const ACC = { mx: { name: 'Mexico', flag: '🇲🇽', lang: 'es-MX' }, es: { name: 'Spain', flag: '🇪🇸', lang: 'es-ES' }, co: { name: 'Colombia', flag: '🇨🇴', lang: 'es-CO' } };
  const WORDS = [
    { en: "What's up?", tb: '¿Cómo está usted?', mx: '¿Qué onda?', es: '¿Qué tal?', co: '¿Qué más?' },
    { en: 'How cool!', tb: '¡Qué bueno!', mx: '¡Qué padre!', es: '¡Qué guay!', co: '¡Qué chévere!' },
    { en: 'Money', tb: 'el dinero', mx: 'la lana', es: 'la pasta', co: 'la plata' },
    { en: 'Work', tb: 'el trabajo', mx: 'la chamba', es: 'el curro', co: 'el camello' },
    { en: 'Buddy', tb: 'amigo', mx: 'güey', es: 'tío', co: 'parce' },
    { en: 'Kid', tb: 'el niño', mx: 'el chamaco', es: 'el crío', co: 'el pelado' }
  ];
  let acc = 'mx', accUser = false, accVisible = false;
  const accSec = $('#accents'), sw = $('.acc-switch'), thumb = $('.thumb', sw), cardsBox = $('#accCards');
  cardsBox.innerHTML = WORDS.map((w, i) =>
    `<article class="acard" style="--i:${i}"><span class="en">${w.en}</span><s title="Textbook">${w.tb}</s><b class="word" lang="es">${w.mx}</b><button class="say" type="button" data-say="${w.mx}" aria-label="Hear ${w.mx}">${PLAY}</button></article>`
  ).join('');
  function moveThumb() {
    const b = $(`button[data-acc="${acc}"]`, sw);
    thumb.style.width = b.offsetWidth + 'px';
    thumb.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  function setAcc(a, byUser) {
    if (byUser) accUser = true;
    if (a === acc) return;
    acc = a; accSec.dataset.acc = a;
    $$('button', sw).forEach(b => b.setAttribute('aria-selected', String(b.dataset.acc === a)));
    moveThumb();
    $$('.acard', cardsBox).forEach((c, i) => {
      const w = $('.word', c), btn = $('.say', c), txt = WORDS[i][a];
      w.classList.remove('flip'); void w.offsetWidth;
      w.textContent = txt; w.classList.add('flip');
      btn.dataset.say = txt; btn.setAttribute('aria-label', 'Hear ' + txt);
    });
    $('#accName').textContent = ACC[a].name;
    renderBook(curTab, true);
  }
  sw.addEventListener('click', e => { const b = e.target.closest('button[data-acc]'); if (b) setAcc(b.dataset.acc, true); });
  sw.addEventListener('keydown', e => {
    const keys = ['mx', 'es', 'co'], i = keys.indexOf(acc);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = keys[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
      setAcc(n, true); $(`button[data-acc="${n}"]`, sw).focus();
    }
  });
  onView([accSec], (el, vis) => { accVisible = vis; }, { threshold: 0.3 });
  if (!RM) setInterval(() => {
    if (accUser || !accVisible || d.hidden) return;
    const keys = ['mx', 'es', 'co']; setAcc(keys[(keys.indexOf(acc) + 1) % 3]);
  }, 3400);
  cardsBox.addEventListener('pointerenter', () => { accUser = accUser || FINE; });

  /* Count-up stats */
  const counters = $$('[data-count]');
  onView([$('.stat-grid')], (el, vis, e, io) => {
    if (!vis) return; io && io.unobserve(el);
    counters.forEach((c, k) => {
      const to = +c.dataset.count;
      if (RM) { c.textContent = to; return; }
      const dur = 1500 + k * 120, t0 = performance.now();
      c.textContent = '0';
      const step = t => { const p = clamp((t - t0) / dur, 0, 1); c.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) raf(step); };
      raf(step);
    });
  }, { threshold: 0 });

  /* Tilt and magnetic (mouse only) */
  if (FINE && !RM) {
    $$('[data-tilt]').forEach(el => {
      el.parentElement.style.perspective = '1100px';
      el.addEventListener('pointermove', e => {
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
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.38).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* How it works: sticky phone story */
  const story = $('#story'), steps = $$('.sstep'), svids = $$('.stage-box video'), snicos = $$('.snico'), sdots = $$('.dots i'), rail = $('#railFill');
  let storyIdx = -1, storyVisible = false;
  function setStory(i) {
    storyIdx = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
    snicos.forEach((s, k) => s.classList.toggle('on', k === i));
    sdots.forEach((s, k) => s.classList.toggle('on', k === i));
    svids.forEach((v, k) => {
      if (k === i) {
        v.classList.add('on');
        if (storyVisible) { loadV(v); if (!RM) { try { v.currentTime = 0; } catch (e) {} playV(v); } }
      } else { v.classList.remove('on'); if (!v.paused) v.pause(); }
    });
    if (storyVisible && svids[i + 1]) loadV(svids[i + 1]);
  }
  function storyUpdate() {
    if (!story || !DESK.matches) return;
    const mid = innerHeight * 0.55;
    let idx = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) idx = i; });
    const sr = story.getBoundingClientRect();
    rail.style.setProperty('--rp', clamp((mid - sr.top) / sr.height, 0, 1).toFixed(4));
    if (idx !== storyIdx) setStory(idx);
  }
  onView([$('.story-stage')], (el, vis) => {
    storyVisible = vis && DESK.matches;
    const v = svids[storyIdx];
    if (!v) return;
    if (storyVisible) { loadV(v); if (!RM) playV(v); if (svids[storyIdx + 1]) loadV(svids[storyIdx + 1]); }
    else if (!v.paused) v.pause();
  }, { threshold: 0.2 });
  onView(steps, (el, vis) => { if (!DESK.matches && vis) el.classList.add('on'); }, { threshold: 0.35 });
  if (DESK.matches) setStory(0);
  DESK.addEventListener && DESK.addEventListener('change', () => { storyIdx = -1; storyUpdate(); });

  /* Inside the app: feature list drives the phone screen */
  const feats = $$('.feat'), scr = $('#insideScr');
  const ALT = {
    home: 'HeyNico Home: ¡Hola!, Your First Order, daily goal and this week\'s study days',
    journey: 'Journey map with the lesson Your First Order at the Corner Café',
    drinks: 'Lesson: Explore the drinks, café, té, agua and jugo with audio buttons',
    accent: 'Choose your accent: Mexican Spanish, Colombian Spanish or Spanish from Spain',
    topics: 'Choose 5 topics you like to talk about, from Travel to Comedy',
    phrases: '¡Bien hecho! Your phrases: Quiero un café, por favor and more'
  };
  const CYCLE = 4500;
  let fi = 0, fTimer = null, insideVisible = false, fPausedUntil = 0;
  scr.style.setProperty('--cycle', CYCLE + 'ms');
  function showFeat(i, user) {
    fi = i;
    const f = feats[i], name = f.dataset.img;
    feats.forEach(x => { x.classList.toggle('on', x === f); x.classList.remove('run'); });
    f.style.setProperty('--cycle', CYCLE + 'ms');
    let img = $(`img[data-n="${name}"]`, scr);
    const reveal = () => $$('img', scr).forEach(x => x.classList.toggle('on', x === img));
    if (!img) {
      img = new Image(); img.alt = ALT[name] || ''; img.dataset.n = name; img.width = 384; img.height = 800;
      img.src = `a/s/${name}.webp`; scr.appendChild(img);
      (img.decode ? img.decode() : Promise.resolve()).then(reveal, reveal);
    } else reveal();
    if (user) fPausedUntil = Date.now() + 12000;
    schedule();
  }
  function schedule() {
    clearTimeout(fTimer);
    if (RM || !insideVisible) return;
    const wait = Math.max(0, fPausedUntil - Date.now());
    if (wait) { fTimer = setTimeout(schedule, wait); return; }
    const f = feats[fi]; void f.offsetWidth; f.classList.add('run');
    fTimer = setTimeout(() => showFeat((fi + 1) % feats.length), CYCLE);
  }
  feats.forEach((f, i) => {
    f.addEventListener('click', () => showFeat(i, true));
    if (FINE) f.addEventListener('mouseenter', () => { if (fi !== i) showFeat(i, true); else fPausedUntil = Date.now() + 12000; });
  });
  onView([$('.inside')], (el, vis) => { insideVisible = vis; if (vis) schedule(); else { clearTimeout(fTimer); feats.forEach(x => x.classList.remove('run')); } }, { threshold: 0.35 });
  onView([$('.inside')], (el, vis, e, io) => {
    if (!vis) return; io && io.unobserve(el);
    Object.keys(ALT).forEach(n => { const im = new Image(); im.src = `a/s/${n}.webp`; });
  }, { rootMargin: '900px 0px' });

  /* Phrasebook */
  const BOOK = {
    'At the café': [['Un café, por favor.', 'A coffee, please.'], ['¿Para llevar o para aquí?', 'To go or for here?'], ['¿Me trae la cuenta, por favor?', 'Could you bring me the check, please?']],
    'Getting around': [['¿Dónde está el metro?', 'Where is the subway?'], ['¿Cómo llego al centro?', 'How do I get downtown?'], ['¿Está lejos de aquí?', 'Is it far from here?']],
    'At the hotel': [[{ mx: 'Tengo una reservación.', es: 'Tengo una reserva.', co: 'Tengo una reserva.' }, 'I have a reservation.'], ['¿Incluye el desayuno?', 'Is breakfast included?'], ['¿A qué hora es la salida?', 'What time is checkout?']],
    'Shopping': [['¿Cuánto cuesta?', 'How much is it?'], ['¿Aceptan tarjeta?', 'Do you take cards?'], ['Solo estoy viendo, gracias.', "I'm just looking, thanks."]],
    'Meeting people': [['Mucho gusto.', 'Nice to meet you.'], ['¿De dónde eres?', 'Where are you from?'], ['¿A qué te dedicas?', 'What do you do?']],
    'Slang': [[{ mx: '¿Qué onda?', es: '¿Qué pasa?', co: '¿Quiubo?' }, "What's up?"], [{ mx: '¡Qué padre!', es: '¡Qué guay!', co: '¡Qué chévere!' }, 'How cool!'], [{ mx: 'Está chido.', es: 'Mola mucho.', co: 'Está bacano.' }, "It's cool."]]
  };
  const tabs = $('#tabs'), book = $('#book'), ind = $('.tab-ind', tabs);
  let curTab = 'At the café';
  Object.keys(BOOK).forEach(k => {
    const b = d.createElement('button');
    b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = k;
    b.addEventListener('click', () => renderBook(k));
    tabs.appendChild(b);
  });
  function moveInd() {
    const b = $$('.tab', tabs).find(x => x.textContent === curTab);
    if (!b) return;
    ind.style.width = b.offsetWidth + 'px'; ind.style.height = b.offsetHeight + 'px';
    ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
  }
  function renderBook(name, soft) {
    curTab = name;
    $$('.tab', tabs).forEach(b => b.setAttribute('aria-selected', String(b.textContent === name)));
    moveInd();
    book.innerHTML = BOOK[name].map(([es, en], i) => {
      const varies = typeof es === 'object', txt = varies ? es[acc] : es;
      return `<div class="row" style="--i:${soft ? 0 : i}"><button class="say" type="button" data-say="${txt}" aria-label="Hear ${txt}">${PLAY}</button><div><b lang="es">${txt}</b><span>${en}</span></div>${varies ? `<em class="acc">${ACC[acc].flag} ${ACC[acc].name}</em>` : ''}</div>`;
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
    p += 'Z';
    // cutouts (even-odd): diamond, two dots, small triangle
    p += `M23 14l7 9-7 9-7-9z M12 38a3.5 3.5 0 1 0 .1 0z M34 38a3.5 3.5 0 1 0 .1 0z M23 40l4 6h-8z M8 9h4v4H8z M34 9h4v4h-4z`;
    return p;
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

  /* Confetti (fixed canvas, used by the CTA and by Nico) */
  const fx = d.createElement('canvas');
  fx.setAttribute('aria-hidden', 'true');
  fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150';
  d.body.appendChild(fx);
  const ctx = fx.getContext('2d');
  const CC = ['#C8202A', '#F9B200', '#2E9D62', '#E86FA5', '#F28C28', '#2456B5', '#FFFFFF'];
  let parts = [], fxOn = false, dpr = 1;
  function sizeFx() { dpr = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; }
  sizeFx();
  function burst(x, y, o = {}) {
    if (RM) return;
    const n = o.n || 90, sp = o.speed || 12, a0 = (o.angle ?? -90) * Math.PI / 180, spr = (o.spread ?? 70) * Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - 0.5) * spr, v = sp * (0.55 + Math.random() * 0.75);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35, c: CC[i % CC.length], t: 0, s: Math.random() < 0.25 });
    }
    if (!fxOn) { fxOn = true; raf(tick); }
  }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.y < innerHeight + 30 && p.t < 260);
    for (const p of parts) {
      p.t++; p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.28; p.x += p.vx + Math.sin(p.t / 9) * 0.6; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.t / 6));
      ctx.globalAlpha = p.t > 200 ? (260 - p.t) / 60 : 1;
      ctx.fillStyle = p.c;
      if (p.s) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 6.3); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length) raf(tick); else { fxOn = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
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
      if (RM || !ans.animate) return;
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

  /* Layout-dependent bits */
  let rz;
  function relayout() { moveThumb(); moveInd(); sizeFx(); buildPicado(); storyUpdate(); }
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relayout, 120); });
  fontsReady.then(() => { moveThumb(); moveInd(); });
  moveThumb(); moveInd(); onScroll();
})();
