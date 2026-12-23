// The name at the foot of the page, drawn in dots. They scatter from the pointer and find their way back
(() => {
  const canvas = document.getElementById("dots"), g = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dots = [], size = 4, w = 0, h = 0, colours = [], ink = "", raf = 0, px = -1e4, py = -1e4, wave = still ? 2 : -1;

  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2), css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim();
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink = v("--text"); colours = [v("--lime"), v("--amber"), v("--line"), v("--dim")];
    const step = Math.max(w / 190, 2.6), pad = Math.min(Math.max(18, w * 0.05), 96);
    size = step * 0.4;
    const t = document.createElement("canvas"); t.width = w; t.height = h;
    const c = t.getContext("2d", { willReadFrequently: true });
    c.font = "500 100px 'Instrument Sans', sans-serif";
    const fs = (100 * (w - pad * 2)) / c.measureText("VoiceBrowser").width;
    c.font = `500 ${fs}px 'Instrument Sans', sans-serif`;
    c.textBaseline = "alphabetic"; c.lineWidth = fs * 0.03; c.lineJoin = "round";
    const base = h * 0.5 + fs * 0.36;
    c.fillText("VoiceBrowser", pad, base); c.strokeText("VoiceBrowser", pad, base);
    const px4 = c.getImageData(0, 0, Math.max(1, w), Math.max(1, h)).data;
    dots = [];
    for (let y = step / 2; y < h; y += step) for (let x = pad; x < w - pad / 2; x += step)
      if (px4[(Math.floor(y) * t.width + Math.floor(x)) * 4 + 3] > 120) dots.push({ x, y, dx: 0, dy: 0, vx: 0, vy: 0, heat: 0, tone: (Math.random() * 4) | 0 });
    draw();
  }
  function draw() {
    g.clearRect(0, 0, w, h);
    for (const d of dots) {
      const hot = d.heat > 0.05 || d.x / w > wave;
      g.fillStyle = hot ? colours[d.tone] : ink;
      g.beginPath(); g.arc(d.x + d.dx, d.y + d.dy, size, 0, 7); g.fill();
    }
  }
  function tick() {
    let busy = wave < 1.1;
    if (busy) wave += 0.012;
    const reach = Math.max(46, w * 0.05);
    for (const d of dots) {
      const ax = d.x + d.dx - px, ay = d.y + d.dy - py, far = Math.hypot(ax, ay) || 1;
      if (far < reach) { const f = (1 - far / reach) * 2.6; d.vx += (ax / far) * f; d.vy += (ay / far) * f; d.heat = 1; }
      d.vx = (d.vx - d.dx * 0.045) * 0.86; d.vy = (d.vy - d.dy * 0.045) * 0.86;
      d.dx += d.vx; d.dy += d.vy; d.heat *= 0.975;
      if (d.heat > 0.05 || Math.abs(d.dx) + Math.abs(d.dy) > 0.05) busy = true;
    }
    draw();
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!raf && !still) raf = requestAnimationFrame(tick); };
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; wake(); });
  canvas.addEventListener("pointerleave", () => { px = py = -1e4; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) wake(); }, { threshold: 0.45 }).observe(canvas);
  let last = 0;
  addEventListener("resize", () => { if (innerWidth !== last) { last = innerWidth; build(); } });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", build);
  (document.fonts ? document.fonts.load("500 40px 'Instrument Sans'") : Promise.resolve()).finally(() => { last = innerWidth; build(); });
})();
