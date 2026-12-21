// Each clip packs Nico and his alpha mask side by side for mobile Safari.
// Hold the last painted frame until the next clip has actually decoded.
window.createNico = (box, quiet) => {
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const buffer = document.createElement('canvas');
  const read = buffer.getContext('2d', { willReadFrequently: true });
  const w = canvas.width, h = canvas.height;
  buffer.width = 2*w;
  buffer.height = h;
  const clips = new Map();
  let visible = !window.IntersectionObserver, active = false, failed = false;
  let video, frame, last = -1, pending = null;
  let action = 'hello';
  function clip(name) {
    if (!clips.has(name)) {
      const v = document.createElement('video');
      v.muted = v.playsInline = true;
      v.loop = name === 'idle';
      v.preload = 'auto';
      v.src = '/v/nico-' + name + '.mp4';
      v.onended = () => {
        if (active && video === v) start(pending ? 'tap' : 'idle');
      };
      v.onerror = () => { if (video === v) { failed = true; stop(); } };
      clips.set(name, v);
    }
    return clips.get(name);
  }
  function cancel() {
    if (!video) return;
    video.pause();
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame);
    else cancelAnimationFrame(frame);
  }
  function start(name) {
    cancel();
    action = name;
    video = clip(name);
    video.currentTime = 0;
    video.playbackRate = 1;
    pending = null;
    last = -1;
    resume();
  }
  function resume() {
    const current = video;
    video.play().catch(e => {
      if (video === current && e.name !== 'AbortError') stop();
    });
    schedule();
  }
  function schedule() {
    frame = video.requestVideoFrameCallback ?
      video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
  }
  function paint(_, meta) {
    if (!active) return;
    const t = Math.round(30 * (meta?.mediaTime ?? video.currentTime));
    if (!video.seeking && video.readyState >= 2 && t !== last) {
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
      box.dataset.action = action;
      if (action === 'hello' && last < 30 && t >= 30) clip('idle');
      if (action === 'idle' && t < last) last = -1;
      if (action === 'idle' && last < 18 && t >= 18) box.dispatchEvent(new Event('nicoglance'));
      if (action !== 'hello' && action !== 'idle') {
        if (last < 16 && t >= 16) box.dispatchEvent(new Event('nicocelebrate'));
        box.style.setProperty('--jump', Math.max(0, 1 - ((t-20)/9.5)**2).toFixed(2));
      }
      last = t;
      if (pending && t >= pending.at) return start(pending.name);
    }
    schedule();
  }
  function stop() {
    active = false;
    cancel();
    box.classList.remove('live');
    box.style.removeProperty('--jump');
  }
  function sync() {
    const net = navigator.connection;
    if (!visible || document.hidden || quiet() || failed || !ctx || !read ||
        net?.saveData || /2g/.test(net?.effectiveType)) return stop();
    if (active) return;
    active = true;
    if (video) resume(); else start('hello');
  }
  if (!visible) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(box);
  document.addEventListener('visibilitychange', sync);
  document.documentElement.addEventListener('motionchange', sync);
  sync();
  return () => {
    sync();
    if (!active || pending || !['hello','idle'].includes(action)) return;
    // Enter the jump from a matching wrist or gaze pose, even mid-wave.
    if (action === 'hello' && last >= 13 && last < 82) {
      const at = [34,44,51,58,65,82].find(f => f > last);
      pending = { at, name: at === 82 ? 'tap' : 'high' };
    } else if (action === 'idle' && ((last >= 57 && last <= 68) || (last >= 116 && last <= 122))) {
      pending = {at: last <= 68 ? 69 : 123, name: 'tap'};
    } else {
      return start(action === 'idle' && last >= 23 && last < 57 ? 'look' : 'tap');
    }
    clip(pending.name);
    video.playbackRate = 1.35;
  };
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
  const still = img => '/a/cast/' + img.dataset.gesture + '-still.webp?v=5';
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
      img.src = '/a/cast/' + name + '.' + format + '?v=5';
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
