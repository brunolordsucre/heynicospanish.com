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
    if (!video.src) video.src = '/v/nico-hola.mp4';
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
