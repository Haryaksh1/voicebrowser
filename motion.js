// The scroll plays the page. Every scene is held still on screen and drawn from one number, how far it has been scrolled.
// With reduced motion, or if a library fails to load, this file does nothing and the page is simply still.
const root = document.documentElement;
if (window.STILL) root.classList.remove("pre");
else (document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mix = (a, b, t) => a + (b - a) * t;
  const inOut = gsap.parseEase("power3.inOut"), out = gsap.parseEase("power3.out"), soft = gsap.parseEase("sine.inOut"), none = (t) => t;
  const seg = (v, a, b, ease = none) => ease(gsap.utils.clamp(0, 1, (v - a) / (b - a)));
  const wide = matchMedia("(min-width: 901px)");
  wide.addEventListener("change", () => location.reload()); // phones and wide screens play different scenes
  const W = wide.matches;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.remove("pre");
  root.classList.add("moving");

  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* A scene gets measured once, then drawn with v, the distance scrolled into it in screen heights */
  const VH = () => $(".hero .stage").clientHeight;
  function scene(el, measure, draw) {
    const go = (self) => draw((self.scroll() - self.start) / VH());
    ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onRefreshInit: measure, onUpdate: go, onRefresh: go, onLeave: go, onLeaveBack: go });
  }

  /* 1. The window closes into the cursor, the cursor writes the headline, the headline settles */
  {
    const win = $(".window"), ink = $(".window .ink"), rail = $(".rail"), inner = $(".rail-in"), caret = $(".caret"), after = $(".after");
    const letters = $$(".rail b"), sides = $$(".side, .press"), shots = $$(".shots img");
    // Words arrive in bursts with a breath between them, the way speech does
    const beats = []; let beat = 0;
    $$(".rail .w").forEach((w, i) => { if (i) beat += 2.2; $$("b", w).forEach(() => { beat += 1; beats.push(beat); }); });
    const T = beats.map((b) => b / beat);
    let m, vw, vh, S, edge, rw, rh, cw, ch, ct, fit, dockY, shown = -1;
    const measure = () => {
      m = parseFloat(getComputedStyle($(".hero .after")).left); vw = root.clientWidth; vh = VH(); S = win.offsetWidth || S;
      edge = letters.map((b) => [b.offsetLeft + b.offsetWidth, b.offsetTop]);
      edge.unshift([letters[0].offsetLeft, letters[0].offsetTop]);
      rw = inner.offsetWidth; rh = inner.offsetHeight; cw = caret.offsetWidth; ch = caret.offsetHeight; ct = caret.offsetTop - (caret._y || 0);
      fit = W ? Math.min(1, (vw - 2 * m) / rw) : 1;
      dockY = W ? vh * 0.15 : 84;
      after.style.top = dockY + rh * fit + (W ? vh * 0.045 : 24) + "px";
    };
    // The place of the cursor between two letters, so the line glides while the letters land
    const glide = (t) => { let i = T.findIndex((x) => x >= t); if (i < 0) return edge.at(-1)[0]; const a = i ? T[i - 1] : 0; return mix(edge[i][0], edge[i + 1][0], (t - a) / (T[i] - a)); };
    const draw = (v) => {
      const type = seg(v, 1.15, 2.95), dock = seg(v, 3.2, 3.85, inOut);
      const n = T.filter((x) => x <= type + 1e-6).length;
      const x0 = W ? vw / 2 : m, y0 = W ? (vh - rh) / 2 : (vh - rh) / 2;
      const x = mix(W ? mix(x0, vw - m, type) - glide(type) : m, m, dock), y = mix(y0, dockY, dock), s = mix(1, fit, dock);
      rail.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
      if (n !== shown) { letters.forEach((b, i) => b.classList.toggle("on", i < n)); shown = n; }
      const gap = n ? cw * 0.9 : 0;
      caret.style.transform = `translate(${edge[n][0] + gap}px, ${edge[n][1]}px)`;

      // The window, first narrower, then shorter, until it is exactly the cursor
      const go = seg(v, 0.04, 0.95), tx = x + edge[0][0] + cw / 2, ty = y + edge[0][1] + ct + ch / 2;
      const w = mix(S, cw, seg(go, 0, 0.94, soft)), h = mix(S, ch, seg(go, 0.12, 1, soft)), move = W ? go : seg(go, 0, 1, soft);
      win.style.transform = `translate(${(tx - vw / 2) * move}px, ${(ty - vh / 2) * move}px)`;
      win.style.clipPath = `inset(${(S - h) / 2}px ${(S - w) / 2}px)`;
      ink.style.opacity = seg(go, 0.72, 0.95);
      win.style.display = go < 1 ? "" : "none";
      caret.style.visibility = go < 1 ? "hidden" : "visible";
      caret.classList.toggle("blink", (v > 0.95 && type === 0) || type === 1);
      sides.forEach((el) => { el.style.opacity = 1 - seg(v, 0.02, 0.22); });
      const a = seg(v, 3.6, 3.95, out);
      after.style.opacity = a;
      after.style.transform = `translateY(${(1 - a) * 40}px)`;
      after.style.pointerEvents = a > 0.5 ? "auto" : "none";
      caret._live = go < 0.6;
    };
    scene($(".hero"), measure, draw);
    after.addEventListener("focusin", () => { if (after.style.opacity < 0.5) lenis.scrollTo(land("title"), { immediate: true }); });
    // The screens inside the window cut from one to the next
    let i = 0;
    setInterval(() => { if (!caret._live || document.hidden) return; shots[i].classList.remove("on"); i = (i + 1) % shots.length; shots[i].classList.add("on"); }, 1150);
  }

  /* 2. One promise lights up at a time */
  {
    const rows = $$(".promises article"), light = (k) => rows.forEach((r, i) => r.classList.toggle("on", i === k));
    if (W) scene($(".promises"), () => {}, (v) => light(v < 0.62 ? 0 : v < 1.24 ? 1 : 2));
    else rows.forEach((r, i) => ScrollTrigger.create({ trigger: r, start: "top 58%", end: "bottom 58%", onEnter: () => light(i), onEnterBack: () => light(i) }));
  }

  /* 3. The glowing card opens to the whole screen, then one line runs through the features */
  {
    const can = $(".can"), sky = $(".can .sky"), arts = $$(".panel article"), bars = $$(".panel .bar");
    ScrollTrigger.create({
      trigger: can, start: "top bottom", end: "top top", onUpdate: open, onRefresh: open,
    });
    function open(self) { const k = 1 - seg(self.progress, 0.35, 1, soft); sky.style.clipPath = `inset(0 ${k * (W ? 5 : 4)}vw ${k * 4}vh)`; }
    const show = (i, t) => {
      bars[i].style.transform = `scaleX(${t})`;
      const a = seg(t, 0.25, 0.85, out);
      [arts[i].children[1], arts[i].children[2]].forEach((el) => { el.style.opacity = a; el.style.transform = `translateY(${(1 - a) * 18}px)`; });
    };
    if (W) scene(can, () => {}, (v) => arts.forEach((_, i) => show(i, seg(v, 0.02 + i * 0.44, 0.5 + i * 0.44))));
    else arts.forEach((a, i) => ScrollTrigger.create({ trigger: a, start: "top 88%", end: "top 50%", onUpdate: (s) => show(i, s.progress), onRefresh: (s) => show(i, s.progress) }));
  }

  /* 4. The stack. The open screen folds into its title as the next one covers it */
  const STEP = 0.78;
  {
    const cards = $$(".stack li"), rows = $$(".stack .fold"), said = $$(".stack .said"), shots = $$(".stack img");
    let fold, tall;
    const measure = () => { fold = rows[0].offsetHeight; tall = cards.map((c) => c.offsetHeight); };
    const draw = (v) => {
      const p = gsap.utils.clamp(0, cards.length - 1, v / STEP), i0 = Math.min(Math.floor(p), cards.length - 2), q = i0 + seg(p - i0, 0.3, 1, soft);
      const keep = W ? 2 : 1; // how many folded titles stay on screen above the open one
      let y = -Math.max(0, q - keep) * fold;
      cards.forEach((c, i) => {
        const k = gsap.utils.clamp(0, 1, q - i);
        c.style.transform = `translateY(${y}px)`;
        c.style.opacity = W ? seg(y, -fold, -fold * 0.2) : seg(y, -fold * 0.3, 0);
        c.style.visibility = y <= -fold ? "hidden" : "visible";
        rows[i].style.opacity = seg(k, 0.55, 0.95);
        said[i].style.opacity = 1 - seg(k, 0.2, 0.6);
        shots[i].style.opacity = 1 - seg(k, 0.35, 1);
        y += mix(tall[i], fold, k);
      });
    };
    scene($(".story"), measure, draw);
    rows.forEach((r, i) => r.addEventListener("click", () => lenis.scrollTo(top($(".story")) + (i * STEP + 0.05) * VH())));
  }

  /* 5. The cursor comes back and opens into the video */
  const OPEN = 2.1;
  {
    const player = $(".player"), ink = $(".player .ink"), note = $(".live-note"), sound = $("#sound"), words = $$(".live-title span");
    let pw, ph, S, cw, ch;
    const measure = () => { pw = player.offsetWidth; ph = player.offsetHeight; S = Math.min(W ? Math.min(VH() * 0.66, innerWidth * 0.34) : innerWidth - 36, ph); cw = $(".caret").offsetWidth; ch = Math.min($(".caret").offsetHeight, ph); };
    const draw = (v) => {
      const grow = seg(v, -0.35, 0.05, out), square = seg(v, 0.12, 0.8, inOut), full = seg(v, 1.05, 1.9, inOut);
      const w = mix(mix(cw, S, square), pw, full), h = mix(mix(ch * grow, S, square), ph, full);
      player.style.clipPath = `inset(${(ph - h) / 2}px ${(pw - w) / 2}px)`;
      ink.style.opacity = 1 - seg(square, 0.05, 0.5);
      const a = seg(v, 0.4, 0.85, out);
      words.forEach((el, i) => {
        el.style.opacity = a;
        el.style.transform = W ? `translateX(${(i ? 1 : -1) * (full * 0.5 * pw - (1 - a) * 60)}px)` : `translateY(${(1 - a) * 30}px)`;
      });
      note.style.opacity = W ? a * (1 - seg(full, 0, 0.25)) : a;
      sound.style.opacity = seg(full, 0.85, 1);
      sound.style.visibility = full > 0.85 ? "visible" : "hidden";
      // The next screen slides over it, and the video drifts up more slowly behind
      if (W) player.style.transform = `translateY(${seg(v, 2.2, 3.2) * -0.14 * ph}px)`;
      player._top = (ph - h) / 2;
    };
    ScrollTrigger.create({ trigger: ".live", start: "top bottom", end: "bottom bottom", onRefreshInit: measure, onUpdate: go, onRefresh: go });
    function go(self) { draw((self.scroll() - self.start) / VH() - 1); }
  }

  /* 6. The lines are read, it trains, it understands */
  {
    const line = $("#line"), meter = $(".meter"), steps = $$(".sheet li"), check = $(".check");
    const draw = (t) => {
      const read = seg(t, 0, 0.55);
      line.textContent = Math.round(mix(1, 30, read));
      meter.style.transform = `scaleX(${mix(1 / 30, 1, read)})`;
      steps.forEach((s, i) => s.classList.toggle("on", t >= [0, 0.55, 0.8][i]));
      check.classList.toggle("on", t >= 0.92);
    };
    if (W) scene($(".accent"), () => {}, (v) => draw(seg(v, 0.05, 1.35)));
    else ScrollTrigger.create({ trigger: ".sheet", start: "top 70%", end: "bottom 80%", onUpdate: (s) => draw(s.progress), onRefresh: (s) => draw(s.progress) });
  }

  /* 7. The tiles come into focus one after another, and Done answers Say it */
  $$(".tile").forEach((tile, i) => {
    gsap.fromTo(tile, { y: 90, scale: 0.94, opacity: 0, filter: "blur(14px)" }, {
      y: 0, scale: 1, opacity: 1, filter: "blur(0px)", ease: "power2.out", clearProps: "filter,transform",
      scrollTrigger: { trigger: W ? ".tiles" : tile, start: W ? `top ${88 - i * 10}%` : "top 96%", end: W ? `top ${46 - i * 10}%` : "top 66%", scrub: true },
    });
  });
  gsap.fromTo(".tile-say h2 span:last-child", { clipPath: "inset(0 100% -10% 0)" }, { clipPath: "inset(0 0% -10% 0)", ease: "none", scrollTrigger: { trigger: ".tiles", start: "top 45%", end: "top 12%", scrub: true } });

  /* 8. Questions arrive line by line */
  gsap.fromTo("#faq h2, .faq details", { opacity: 0, y: 36 }, { opacity: 1, y: 0, stagger: 0.12, ease: "power2.out", scrollTrigger: { trigger: "#faq", start: "top 78%", end: "top 12%", scrub: true } });

  /* The bar changes its colour with the screen below it */
  const sky = $(".can .stage"), live = $(".live"), player = $(".player"), accent = $(".accent"), bar = $("header");
  const paint = () => {
    const mid = bar.offsetHeight / 2, on = (r) => r.top <= mid && r.bottom > mid;
    const film = on(live.getBoundingClientRect()) && accent.getBoundingClientRect().top > mid;
    const now = film ? (W && player._top < mid ? "dark" : "paper") : on(sky.getBoundingClientRect()) ? "glow" : "";
    if (now !== (root.dataset.bar || "")) now ? (root.dataset.bar = now) : delete root.dataset.bar;
  };
  lenis.on("scroll", paint);
  ScrollTrigger.addEventListener("refresh", paint);

  /* Links land where a scene has something to show, not where it begins */
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  function land(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (id === "title") return top($(".hero")) + 3.95 * VH();
    if (id === "live") return top(el) + (OPEN - 0.05) * VH();
    if (id === "faq") return top(el) - 20;
    if (id === "features") return top($(".promises")) + 2;
    return top(el) + 2;
  }
  // A link reached with the keyboard is never still hidden by its scene
  if (W) $(".panel").addEventListener("focusin", () => { const y = top($(".can")) + 2 * VH(); if (scrollY < y) lenis.scrollTo(y, { immediate: true }); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const id = a.hash.slice(1), y = land(id);
    if (y === null) return;
    e.preventDefault();
    history.pushState(null, "", a.hash);
    const far = Math.abs(y - scrollY) / VH();
    lenis.scrollTo(y, { duration: gsap.utils.clamp(0.9, 2.4, far * 0.22), easing: inOut });
    if (id === "main") $("#main").setAttribute("tabindex", "-1"), $("#main").focus({ preventScroll: true });
  });

  ScrollTrigger.refresh();
  if (location.hash.length > 1) { const y = land(location.hash.slice(1)); if (y !== null) requestAnimationFrame(() => lenis.scrollTo(y, { immediate: true })); }
});
