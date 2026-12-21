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
    if (!video.src) video.src = '/v/nico-hola-hd.mp4';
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
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const playing = new Map();
  const played = new WeakSet();
  const still = img => '/a/cast/' + img.dataset.gesture + '-still.webp?v=4';
  function stop(img) {
    img.onload = img.onerror = null;
    clearTimeout(playing.get(img));
    playing.delete(img);
    const poster = still(img);
    if (!img.src.endsWith(poster)) img.src = poster;
  }
  function update(img, replay = false) {
    const active = visible.has(img) && !document.hidden && !motion.matches &&
      !document.documentElement.classList.contains('still') && !navigator.connection?.saveData &&
      !/2g/.test(navigator.connection?.effectiveType) &&
      (!img.matches('.snico') || img.matches('.on'));
    if (!active) {
      played.delete(img);
      stop(img);
      return;
    }
    if (playing.has(img) || (played.has(img) && !replay)) return;
    const card = img.closest('.card');
    const columns = card ? getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length : 1;
    const delay = !replay && columns > 1 ? [...card.parentElement.children].indexOf(card) % columns * 260 : 0;
    const name = img.dataset.gesture;
    function play(format) {
      const hd = format === 'avif';
      const duration = ({accent:2800, travel:3500})[name] || 2600;
      img.onerror = () => hd ? play('webp') : stop(img);
      img.onload = () => {
        img.onload = img.onerror = null;
        played.add(img);
        playing.set(img, setTimeout(() => stop(img), duration));
      };
      img.src = '/a/cast/' + name + '.' + format + '?v=4';
    }
    playing.set(img, setTimeout(() => play('avif'), delay));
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
    const art = img.closest('.art');
    if (art) {
      art.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') update(img, true);
      });
      art.addEventListener('click', () => update(img, true));
    }
    if (img.matches('.snico')) changes.observe(img, {attributes:true, attributeFilter:['class']});
  });
  const refresh = () => visible.forEach(img => update(img));
  document.addEventListener('visibilitychange', refresh);
  document.documentElement.addEventListener('motionchange', refresh);
  motion.addEventListener?.('change', refresh);
})();
