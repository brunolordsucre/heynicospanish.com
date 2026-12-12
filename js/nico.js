// The left half contains Nico, the right half his grayscale opacity mask.
// A single H.264 decoder keeps both in sync, including on mobile Safari.
window.createNico = (box, quiet) => {
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const buffer = document.createElement('canvas');
  const read = buffer.getContext('2d', { willReadFrequently: true });
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  const w = canvas.width, h = canvas.height;
  buffer.width = 2 * w;
  buffer.height = h;
  let visible = !('IntersectionObserver' in window), active = false, failed = false;
  let frame, lastTime = -1;
  const native = !!video.requestVideoFrameCallback;
  function paint() {
    if (!active) return;
    if (video.readyState >= 2 && video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      read.drawImage(video, 0, 0);
      const pixels = read.getImageData(0, 0, 2*w, h);
      const data = pixels.data;
      for (let y = 0; y < h; y++) {
        let p = y * w * 8;
        const end = p + 4*w;
        for (; p < end; p += 4) {
          const alpha = data[p + 4*w];
          data[p+3] = alpha < 10 ? 0 : alpha > 245 ? 255 : alpha;
        }
      }
      ctx.putImageData(pixels, 0, 0, 0, 0, w, h);
      box.classList.add('live');
    }
    frame = native ? video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
  }
  function stop() {
    active = false;
    video.pause();
    if (native) video.cancelVideoFrameCallback(frame);
    else cancelAnimationFrame(frame);
    box.classList.remove('live');
  }
  function sync() {
    const net = navigator.connection;
    if (!visible || document.hidden || quiet() || failed || !ctx || !read ||
        net?.saveData || /2g/.test(net?.effectiveType)) return stop();
    if (active) return;
    active = true;
    lastTime = -1;
    if (!video.src) video.src = '/v/nico-hola.mp4?v=nico3d1';
    video.play().catch(e => { if (e.name !== 'AbortError') stop(); });
    paint();
  }
  video.addEventListener('error', () => { failed = true; stop(); });
  if (!visible) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(box);
  document.addEventListener('visibilitychange', sync);
  document.documentElement.addEventListener('motionchange', sync);
  sync();
  return () => { sync(); if (active && video.readyState >= 2) video.currentTime = 0.45; };
};

// Play one gesture per appearance. The four story poses share the same
// viewport position, so only start the one selected by the story timeline.
(() => {
  // Small screens use a separate phone in each step instead of the sticky stage.
  const poses = document.querySelectorAll('.snico');
  document.querySelectorAll('.sstep .m-media').forEach((slot, i) => {
    if (!poses[i]) return;
    const pose = poses[i].cloneNode(false);
    pose.className = 'mobile-gesture';
    slot.append(pose);
  });
  // Each place on the page uses one of the 3D characters: [file, length in ms].
  const cast = {
    welcome: ['wave', 3208],
    bye: ['wave', 3208],
    travel: ['explorer', 3583],
    journey: ['explorer', 3583],
    accent: ['teacher', 3417],
    study: ['student', 3792],
    listen: ['listening', 4000],
    hear: ['listening', 4000],
    busy: ['typing', 3583],
    cheer: ['victory', 3208],
    reward: ['victory', 3208],
    family: ['family', 4000],
    features: ['thumbsup', 3208],
    compare: ['thumbsup', 3208],
    speak: ['talking', 3583],
    help: ['talking', 3583],
    move: ['moving', 3208],
  };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 860px)');
  const visible = new Set();
  const timers = new Map();
  function update(img) {
    const active = visible.has(img) && !document.hidden && !motion.matches &&
      !document.documentElement.classList.contains('still') && !navigator.connection?.saveData &&
      (!img.matches('.snico') || img.matches('.on'));
    const base = '/a/cast/' + img.dataset.gesture;
    if (!active) {
      img.onload = null;
      clearTimeout(timers.get(img));
      timers.delete(img);
      img.src = base + '-still.webp';
    } else if (!timers.has(img)) {
      const card = img.closest('.card');
      const delay = card ? [...document.querySelectorAll('.card .art img')].indexOf(img) % 3 * 320 : 0;
      timers.set(img, setTimeout(() => {
        img.onload = () => {
          img.onload = null;
          timers.set(img, setTimeout(() => { img.src = base + '-still.webp'; }, cast[img.dataset.gesture][1]));
        };
        img.src = '/a/cast/3d/' + cast[img.dataset.gesture][0] + (small.matches ? '-s.webp' : '.webp');
      }, delay));
    }
  }
  if (!window.IntersectionObserver) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) visible.add(target); else visible.delete(target);
      update(target);
    }
  });
  const changes = new MutationObserver(entries => entries.forEach(e => update(e.target)));
  document.querySelectorAll('img[data-gesture]').forEach(img => {
    observer.observe(img);
    if (img.matches('.snico')) changes.observe(img, {attributes:true, attributeFilter:['class']});
  });
  const refresh = () => visible.forEach(update);
  document.addEventListener('visibilitychange', refresh);
  document.documentElement.addEventListener('motionchange', refresh);
  motion.addEventListener?.('change', refresh);
})();
