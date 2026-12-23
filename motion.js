// Motion for the whole page. One room, one light, one camera.
// The light (light.js) sits behind everything. The scroll moves the camera through the page.
// GSAP runs the timelines, Lenis smooths the scroll.
// With reduced motion, or if a library fails to load, this file does nothing and the page is simply still.
(() => {
  const root = document.documentElement;
  if (window.STILL) { root.classList.remove("pre"); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);
  ScrollTrigger.config({ ignoreMobileResize: true });
  CustomEase.create("out", "0.23, 1, 0.32, 1");
  CustomEase.create("move", "0.77, 0, 0.175, 1");
  gsap.defaults({ ease: "out", duration: 0.9 });
  root.classList.add("moving");

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  // Phones get simpler camera moves. Turning a tablet across the line starts the page again with the right set
  const narrow = matchMedia("(max-width: 900px)"), phone = narrow.matches;
  narrow.addEventListener("change", () => location.reload());
  const vh = (n) => innerHeight * n;
  const { clamp, interpolate, mapRange } = gsap.utils;

  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const light = makeLight();
  const L = light ? light.now : { open: 0, wave: 0 };
  // A spoken line sends one swell of light through the room
  const swell = () => { hear(); gsap.fromTo(L, { wave: 0 }, { wave: 1, duration: 1.7, ease: "power1.out", overwrite: "auto" }); };
  // And the sound waves in the logo beside Free download draw themselves again, because it heard the line
  const hear = () => gsap.fromTo(".wave", { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: 0.55, stagger: 0.12, overwrite: true });

  // Scroll positions other parts need, filled in as each scene is built
  const at = {};

  /* Shared moves */

  const shut = "inset(0% 100% 0% 0%)", open = "inset(0% 0% 0% 0%)";

  // Headings come up from behind a clean edge, line by line, then go back to being normal text
  function rise(tl, el, at, { type = "lines", time = 0.95, each = 0.075 } = {}) {
    $$("br", el).forEach((b) => { if (getComputedStyle(b).display === "none") b.replaceWith(" "); });
    const s = SplitText.create(el, { type: type === "chars" ? "lines,chars" : "lines", mask: "lines", aria: "none" });
    tl.set(el, { opacity: 1 }, 0).from(s[type], { yPercent: 108, duration: time, stagger: each, onComplete: () => s.revert() }, at);
  }
  // Smaller text only follows, quietly
  const follow = (tl, el, at) => tl.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, clearProps: "transform,opacity" }, at);
  // The thin rule above a block waits at zero width and is drawn from the left
  function ruled(el) {
    const i = document.createElement("i");
    i.className = "rule";
    el.prepend(i);
    el.classList.add("ruled");
    gsap.set(i, { scaleX: 0 });
    return (tl, at) => tl.to(i, { scaleX: 1, duration: 0.95, ease: "move" }, at);
  }
  // Words stay inline, so a line never wraps differently while it lights up
  const words = (el) => SplitText.create(el, { type: "words", tag: "span", wordsClass: "word", aria: "none" }).words;
  // Handwriting appears in the direction it is written
  const write = (tl, el, at, time) => tl.fromTo(el, { opacity: 1, clipPath: "inset(-20% 100% -20% 0%)" }, { clipPath: "inset(-20% 0% -20% 0%)", duration: time, ease: "power2.inOut", clearProps: "clipPath" }, at);
  // Runs once, when the block comes into view. Parts are measured at that moment, so any screen size works
  function scene(trigger, start, hidden, build) {
    if (hidden.length) gsap.set(hidden, { opacity: 0 });
    ScrollTrigger.create({ trigger, start, once: true, onEnter: () => build(gsap.timeline()) });
  }
  // Where an element sits inside another, without any transforms
  function place(el, inside) {
    const r = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight };
    for (let e = el; e && e !== inside; e = e.offsetParent) { r.x += e.offsetLeft; r.y += e.offsetTop; }
    return r;
  }

  /* The top bar. Free download stays where it is for the whole page. As the dive starts, the logo, the menu and
     the line are pulled into the button like a tape, and the logo locks on beside it. The top of the page lets it out again */
  function bar() {
    const tape = $(".tape"), logo = $(".mark .logo"), btn = $("header .btn"), line = document.createElement("i");
    line.className = "rule";
    $("header .wrap").append(line);
    const right = (el) => { const r = place(el, null); return r.x + r.w; };
    gsap.timeline({
      // Quick at first, so the name is gone before the headline comes past
      defaults: { ease: "power1.out", duration: 1 },
      scrollTrigger: { start: 0, end: () => vh(phone ? 0.13 : 0.5), scrub: true, invalidateOnRefresh: true, onLeave: hear },
    }).fromTo([".mark", ".links"], { x: 0 }, { x: () => right(tape) - $(".mark").offsetLeft - logo.clientWidth + 0.5 }, 0)
      .fromTo(logo, { scale: 1 }, { scale: () => btn.offsetHeight / logo.clientHeight }, 0)
      .fromTo(".logo rect", { attr: { rx: 14 } }, { attr: { rx: 0 } }, 0)
      .fromTo(line, { scaleX: 1 }, { scaleX: 0 }, 0)
      .fromTo("header", { "--dock": 0 }, { "--dock": 1, ease: "none", duration: 0.4 }, 0.6)
      .set(".links, .mark span", { visibility: "hidden" }, 1);
  }

  /* Hero. The light comes on, then the scroll flies the camera into the Start talking button */
  function hero() {
    const box = $(".hero"), wrap = $(".hero > .wrap"), app = $(".scene"), tl = gsap.timeline({ paused: true });
    // The opening moves this inner layer, the scroll moves the outer one. On one element, a scroll that starts
    // during the opening would remember it half faded and leave it like that at the top of the page
    const inner = document.createElement("div");
    inner.append(...app.childNodes);
    app.append(inner);
    root.classList.remove("pre");
    tl.fromTo(L, { open: 0 }, { open: 1, duration: 2, ease: "power2.out" }, 0)
      .from(".hero-bg", { opacity: 0, duration: 1.6, ease: "power2.out" }, 0);
    $$("#title > span").forEach((l, i) => rise(tl, l, 0.15 + i * 0.09, { time: 1.05 }));
    tl.from(".lede", { opacity: 0, y: 18 }, 0.46)
      .from(".cta", { opacity: 0, y: 12 }, 0.56)
      .from(inner, { opacity: 0, y: 130, rotation: 9, duration: 1.3 }, 0.3)
      .from(".hero .ring path", { drawSVG: "0%", duration: 0.75, ease: "move" }, 1.05)
      .from(".note", { clipPath: "inset(-20% 0% -20% 100%)", duration: 0.7, ease: "power2.inOut" }, 1.35)
      .from(".note path", { drawSVG: "0%", duration: 0.35, stagger: 0.25, ease: "power2.inOut" }, 1.4)
      .from(".corners p", { opacity: 0, duration: 0.7 }, 0.7);

    // Everything flies apart around one point, the button in the app window
    const aim = () => {
      const r = place(app, wrap), x = r.x + r.w / 2, y = r.y + r.w * (860 / 700) * 0.465;
      wrap.style.perspectiveOrigin = `${x}px ${y}px`;
      L.eyeX = x / innerWidth;
      L.eyeY = 1 - (y - (box.offsetHeight - innerHeight)) / innerHeight;
    };
    aim();
    const fly = phone ? 0.8 : 1.1;
    const cam = gsap.timeline({
      defaults: { ease: "none", duration: 1 },
      scrollTrigger: {
        trigger: box, start: "bottom bottom", end: () => "+=" + vh(fly + 1), pin: true, scrub: true, invalidateOnRefresh: true, onRefresh: aim,
        onUpdate: (st) => { if (st.progress > 0.01 && tl.isActive()) tl.timeScale(5); },
      },
    });
    const [one, two, three] = $$("#title > span");
    cam.fromTo(one, { z: 0 }, { z: 820 }, 0)
      .fromTo(two, { z: 0 }, { z: 700 }, 0)
      .fromTo(three, { z: 0 }, { z: 760 }, 0)
      .fromTo(".hero-copy", { z: 0 }, { z: 800 }, 0)
      .fromTo(".corners", { z: 0 }, { z: 600 }, 0)
      .fromTo([one, two, three, ".hero-copy", ".corners"], { opacity: 1 }, { opacity: 0, duration: 0.45, immediateRender: false }, 0.3)
      .fromTo(".note", { opacity: 1 }, { opacity: 0, duration: 0.25, immediateRender: false }, 0.1)
      .fromTo(app, { z: 0 }, { z: 915, ease: "sine.out" }, 0)
      .to(app, { rotation: 0, duration: 0.6 }, 0)
      .fromTo(app, { opacity: 1 }, { opacity: 0, duration: 0.3, immediateRender: false }, 0.7)
      .fromTo(".hero-bg", { opacity: 1 }, { opacity: 0, immediateRender: false }, 0)
      .to({}, { duration: 1 / fly }, 1);
    at.flown = () => cam.scrollTrigger.start + vh(fly);

    // The note says press it, so pressing it goes in
    app.addEventListener("click", () => {
      gsap.timeline().to(".scene img, .scene .ring", { scale: 0.97, duration: 0.12 }).to(".scene img, .scene .ring", { scale: 1, duration: 0.3 });
      swell();
      lenis.scrollTo("#features", { duration: 2.6, easing: gsap.parseEase("power2.inOut") });
    });
    if (scrollY > vh(0.5)) tl.progress(1); else tl.play();
  }

  /* Private, Offline, Customizable, and What it can do. They come in from the distance as the camera arrives */
  function features() {
    const main = $(".usp-main"), pair = $$(".pair article"), four = $$(".features article"), rail = $("#features .rail");
    if (!phone) {
      const cam = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.86 }, scrollTrigger: { trigger: "#features", start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true } });
      // The section scrolls up as usual, and this holds it in the middle of the screen meanwhile
      cam.fromTo("#features > .wrap", { y: () => -innerHeight }, { y: 0, ease: "none", duration: 1 }, 0);
      [[main, 900], [pair[0], 1500], [pair[1], 2100], [rail, 1200], [four[0], 2000], [four[1], 2700], [four[2], 2400], [four[3], 3200]].forEach(([el, far], i) => {
        cam.fromTo(el, { z: -far }, { z: 0 }, i * 0.018).fromTo(el, { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.32 }, 0.06 + far / 16000);
      });
      return;
    }
    const parts = (a) => [$("h3", a), $("p", a)];
    const draw = new Map([...pair, ...four].map((a) => [a, ruled(a)]));
    const enter = (tl, a, t) => { draw.get(a)(tl, t); rise(tl, $("h3", a), t + 0.14); follow(tl, $("p", a), t + 0.26); };
    scene(".usp", "top 90%", [main, ...pair.flatMap(parts)], (tl) => {
      tl.set(main, { opacity: 1 }, 0).fromTo(main, { clipPath: shut }, { clipPath: open, duration: 0.95, ease: "move", clearProps: "clipPath" }, 0);
      rise(tl, $("h2", main), 0.38);
      follow(tl, $("p", main), 0.52);
      pair.forEach((a, i) => enter(tl, a, 0.2 + i * 0.11));
    });
    scene(rail, "top 90%", [$("h2", rail), $("p", rail)], (tl) => { rise(tl, $("h2", rail), 0, { time: 1.1, each: 0.1 }); follow(tl, $("p", rail), 0.2); });
    four.forEach((a) => scene(a, "top 92%", parts(a), (tl) => enter(tl, a, 0)));
  }

  /* How it works. The page holds still and the scroll plays one spoken request, screen by screen.
     Then the last screen comes at the camera and turns into the video */
  function story() {
    const cards = $$(".card"), said = $("#said"), stage = $("#stage"), n = cards.length;
    const steps = (n - 1) * 0.6, leave = phone ? 0 : 1, out = { by: 0 };
    let on = -1, now = 0, aim = null;
    const lay = () => {
      const step = Math.min(stage.clientWidth * (phone ? 0.24 : 0.2), 330), o = out.by;
      const near = 1600 * (1 - cards[0].offsetWidth / (Math.max(innerWidth, innerHeight) * 1.1));
      cards.forEach((c, i) => {
        const d = i - now, a = Math.abs(d), front = i === n - 1 && o > 0;
        gsap.set(c, {
          xPercent: -50, yPercent: -50, x: d * step * (1 + o * 2.2), y: a * a * 7, z: front ? near * o : -a * 170,
          rotationY: clamp(-62, 62, -d * 38), rotationZ: d * 1.6, zIndex: 40 - Math.round(a * 10),
          opacity: clamp(0, 1, 3 - a) * (front ? clamp(0, 1, (1 - o) * 5) : clamp(0, 1, 1 - o * 2)), "--dark": Math.min(0.62, a * 0.62),
        });
      });
    };
    // The spoken words roll up when going forward and down when going back
    const speak = (i, way) => {
      if (i === on) return;
      if (on >= 0) swell();
      on = i;
      cards.forEach((c, k) => { c.classList.toggle("on", k === i); c.setAttribute("aria-current", k === i); c.tabIndex = Math.abs(k - i) > 2 ? -1 : 0; });
      $$("span", said).forEach((s) => { s.ariaHidden = "true"; gsap.killTweensOf(s); gsap.to(s, { yPercent: -110 * way, opacity: 0, duration: 0.26, ease: "power2.out", onComplete: () => s.remove() }); });
      const s = document.createElement("span");
      s.textContent = cards[i].dataset.said;
      said.append(s);
      gsap.from(s, { yPercent: 110 * way, duration: 0.6 });
    };
    // Each screen rests for a moment before the next one moves in
    const ease = gsap.parseEase("power2.inOut");
    const settle = (p) => { const k = Math.floor(p); return k + ease(clamp(0, 1, (p - k - 0.2) / 0.6)); };

    scene("#how", "top 60%", [".arc-note"], (tl) => write(tl, ".arc-note", 0, 1.1));
    gsap.fromTo(stage, { y: 140, scale: 0.8 }, { y: 0, scale: 1, ease: "none", scrollTrigger: { trigger: "#how", start: "top bottom", end: "top top", scrub: true } });
    const play = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#how", start: "top top", end: () => "+=" + vh(steps + leave), pin: true, scrub: true, invalidateOnRefresh: true, onRefresh: lay,
        onUpdate: (st) => {
          const p = Math.min(1, (st.progress * (steps + leave)) / steps);
          now = settle(p * (n - 1));
          lay();
          speak(Math.round(now), st.direction);
        },
      },
    }).fromTo(".disc", { rotation: 0 }, { rotation: 540, duration: steps }, 0)
      .fromTo(".stage .ring circle", { drawSVG: "0%" }, { drawSVG: "100%", duration: steps }, 0);
    if (leave) play
      .fromTo(out, { by: 0 }, { by: 1, duration: 0.8, ease: "power1.inOut" }, steps + 0.05)
      .to(".disc, .stage .ring, .said-row", { opacity: 0, duration: 0.3 }, steps + 0.05)
      .fromTo("#how .hand", { opacity: 1 }, { opacity: 0, duration: 0.3, immediateRender: false }, steps + 0.05)
      .to({}, { duration: 0.15 }, steps + 0.85);
    at.how = () => play.scrollTrigger.start;
    at.told = () => play.scrollTrigger.start + vh(steps);

    // The buttons move the scroll itself. A second quick press counts from where the first was heading
    const go = (i) => {
      aim = clamp(0, n - 1, i);
      lenis.scrollTo(at.how() + (aim / (n - 1)) * vh(steps), { duration: 0.9, easing: gsap.parseEase("move"), onComplete: () => { aim = null; } });
    };
    const by = (d) => go((aim ?? on) + d);
    lenis.on("virtual-scroll", () => { aim = null; });
    cards.forEach((c, i) => c.addEventListener("click", () => go(i)));
    $("#prev").addEventListener("click", () => by(-1));
    $("#next").addEventListener("click", () => by(1));
    stage.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") by(-1); if (e.key === "ArrowRight") by(1); });
    // The note says swipe, so a sideways swipe works too
    let x = 0, y = 0;
    stage.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0], d = t.clientX - x;
      if (Math.abs(d) > 40 && Math.abs(d) > 1.5 * Math.abs(t.clientY - y)) by(d < 0 ? 1 : -1);
    }, { passive: true });
    speak(0, 1);
    lay();
  }

  /* Watch it work. The video fills the screen, then the camera steps back and it settles into its frame */
  function live() {
    const rail = $("#live .rail"), player = $(".player"), hold = $("#live .hold"), title = (tl) => { rise(tl, $("h2", rail), 0, { time: 1.1, each: 0.1 }); follow(tl, $("p", rail), 0.2); };
    if (phone) {
      scene(rail, "top 86%", [$("h2", rail), $("p", rail)], title);
      gsap.timeline({ scrollTrigger: { trigger: player, start: "top 98%", end: "center 60%", scrub: 0.4 } })
        .fromTo(player, { clipPath: "inset(24% 30% 24% 30%)" }, { clipPath: open, ease: "power1.out" }, 0)
        .fromTo(".player video", { scale: 1.3 }, { scale: 1, ease: "power1.out" }, 0);
      at.live = () => ScrollTrigger.create({ trigger: "#live", start: "top top" }).start;
      return;
    }
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: "#live", start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true } })
      .fromTo(hold, { y: () => -innerHeight }, { y: 0, duration: 1 }, 0)
      .fromTo(hold, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.6);
    const full = (k) => () => {
      const r = place(player, hold), w = innerWidth, h = hold.offsetHeight;
      return { x: w / 2 - r.x - r.w / 2, y: h / 2 - r.y - r.h / 2, scale: Math.max(w / r.w, h / r.h) * 1.01 }[k];
    };
    const back = gsap.timeline({ scrollTrigger: { trigger: "#live", start: "top top", end: () => "+=" + vh(1.15), pin: true, scrub: true, invalidateOnRefresh: true } })
      .fromTo(player, { x: full("x"), y: full("y"), scale: full("scale") }, { x: 0, y: 0, scale: 1, duration: 0.8, ease: "power2.inOut" }, 0.08)
      .fromTo("#sound", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.85)
      .to({}, { duration: 0.05 }, 0.95);
    at.live = () => back.scrollTrigger.start;
    at.settled = () => back.scrollTrigger.end;
    scene("#live", () => at.live() + vh(0.6), [$("h2", rail), $("p", rail)], title);
  }

  /* Even better with your voice. The words light up as if someone were reading them */
  function accent() {
    const title = $("#accent-title"), text = $(".accent > div p"), sheet = $(".sheet"), hand = $(".accent .hand"), line = $("#line");
    scene(".accent", "top 82%", [title], (tl) => rise(tl, title, 0, { time: 1.1, each: 0.1 }));
    gsap.fromTo(words(text), { opacity: 0.18 }, { opacity: 1, stagger: 0.12, ease: "none", scrollTrigger: { trigger: text, start: "top 88%", end: phone ? "bottom 60%" : "bottom 66%", scrub: true } });
    // The sheet drops onto the page like paper onto a table
    gsap.fromTo(sheet, { y: phone ? 90 : 260, rotation: phone ? 3 : 9, rotationX: phone ? -20 : -48, transformPerspective: 1300, transformOrigin: "50% 100%" },
      { y: 0, rotation: 0, rotationX: 0, ease: "power1.out", scrollTrigger: { trigger: ".accent", start: "top bottom", end: phone ? "bottom 90%" : "center 56%", scrub: 0.5 } });
    scene(hand, "top 92%", [hand], (tl) => write(tl, hand, 0, 1.2));
    const quote = words($("blockquote", sheet)), rows = $$("li", sheet), tick = $(".check i", sheet), count = { n: 1 };
    gsap.set(quote, { opacity: 0.22 });
    gsap.set(rows, { "--draw": 0 });
    gsap.set(tick, { "--tick": 0 });
    line.textContent = 1;
    scene($("blockquote", sheet), "top 80%", [], (tl) => tl
      .to(count, { n: 12, duration: 1.1, ease: "power2.out", snap: "n", onUpdate: () => { line.textContent = count.n; } }, 0)
      .to(quote, { opacity: 1, duration: 0.35, stagger: 0.17, ease: "none" }, 0.3)
      .to(rows, { "--draw": 1, duration: 0.8, stagger: 0.12, ease: "move" }, 0.6)
      .to(tick, { "--tick": 1, duration: 0.3 }, 1.5));
  }

  /* Say it. Done. The words fill the screen and the camera steps back. Only when they have reached their own
     size do the downloads show, and scrolling back hides them before the words grow again */
  function final() {
    const h = $("#download-title"), how = $(".how-to"), panels = $(".downloads"), [say, done] = $$(":scope > span", h);
    const big = () => {
      const r = place(h, $("#download"));
      return Math.min((innerWidth - 2 * r.x) / (say.offsetWidth * 1.02), (innerHeight * 0.96 - r.y) / (r.h * 0.56));
    };
    const back = gsap.timeline({ scrollTrigger: { trigger: "#download", start: "top top", end: () => "+=" + vh(phone ? 0.95 : 1.3), pin: true, scrub: true, invalidateOnRefresh: true } })
      .fromTo(h, { scale: big }, { scale: 1, duration: 0.67, ease: "power2.inOut" }, 0.04)
      .fromTo([how, panels], { opacity: 0, pointerEvents: "none" }, { opacity: 1, pointerEvents: "auto", duration: 0.03, ease: "none" }, 0.72)
      .to({}, { duration: 0.25 }, 0.75);
    at.final = () => back.scrollTrigger.start;
    at.done = () => back.scrollTrigger.end;
    const step = (n) => () => interpolate(at.final(), at.done(), n);
    scene("#download", "top 48%", [say], (tl) => rise(tl, say, 0, { type: "chars", time: 1.15, each: 0.05 }));
    scene("#download", step(0.3), [done], (tl) => { swell(); rise(tl, done, 0, { type: "chars", time: 1, each: 0.045 }); });
    // Someone moving with the Tab key is taken to where the panels can be seen
    panels.addEventListener("focusin", () => { if (lenis.scroll < step(0.75)()) lenis.scrollTo(at.done(), { immediate: true }); });
    $$(".downloads article").forEach((a, i) => {
      const name = $("h3", a), about = $("p", a), btn = $(".btn", a), draw = ruled(a);
      scene("#download", step(0.74), [name, about, btn], (tl) => {
        const t = [0, 0.1, 0.17][i];
        draw(tl, t);
        rise(tl, name, t + 0.14);
        follow(tl, about, t + 0.24);
        tl.set(btn, { opacity: 1 }, 0).fromTo(btn, { clipPath: shut }, { clipPath: open, duration: 0.85, ease: "move", clearProps: "clipPath" }, t + 0.16);
      });
    });
  }

  function faq() {
    const h = $("#faq-title"), rows = $$(".faq details"), draw = rows.map(ruled);
    scene(h, "top 90%", [h], (tl) => rise(tl, h, 0));
    scene(".faq", "top 92%", rows.map((r) => $("summary", r)), (tl) => rows.forEach((r, i) => {
      const t = i * 0.07 - i * i * 0.004;
      draw[i](tl, t);
      follow(tl, $("summary", r), t + 0.12);
    }));
    // An answer opening changes the page height, so everything is measured again
    rows.forEach((d) => d.addEventListener("toggle", () => setTimeout(() => { lenis.resize(); ScrollTrigger.refresh(); }, 320)));
  }

  /* What the light does along the page. Each mark is a scroll position and how the light looks there */
  function lights() {
    if (!light) return;
    let marks = [];
    const measure = () => {
      const top = (s) => { const t = ScrollTrigger.create({ trigger: s, start: "top top" }), y = t.start; t.kill(); return y; };
      const said = { turn: 1, glow: phone ? 0.8 : 1, push: 0, x: 0.5, y: 0.46 }, quiet = { turn: 0.5, glow: 0.13, push: 0, x: 0.15, y: 0.85 };
      marks = [
        [0, { turn: 0, glow: 1, push: 0, x: 0.32, y: 0.38 }],
        [at.flown() - vh(0.45), { turn: 0, glow: 0.9, push: 0.7, x: 0.5, y: 0.4 }],
        [at.flown() + vh(0.25), { turn: 0, glow: 0.2, push: 1, x: 0.5, y: 0.45 }],
        [top("#features"), quiet], [Math.max(top("#features") + 2, at.how() - vh(0.55)), quiet],
        [at.how(), said], [at.told(), said],
        [at.told() + vh(0.8), { ...said, push: 1, glow: 0.35 }],
        [top("#accent") - vh(0.5), { turn: 0, glow: 0.1, push: 0, x: 0.95, y: 0.4 }],
        [top("#accent"), { turn: 0, glow: phone ? 0.12 : 0.34, push: 0, x: 0.9, y: 0.5 }],
        [at.final(), { turn: 0, glow: 0.14, push: 0, x: 0.7, y: 0.4 }],
        [interpolate(at.final(), at.done(), 0.35), { turn: 0, glow: phone ? 0.45 : 0.62, push: 0, x: 0.8, y: 0.6 }],
        [interpolate(at.final(), at.done(), 0.74), { turn: 0, glow: phone ? 0.3 : 0.5, push: 0, x: 0.8, y: 0.75 }],
        [at.done(), { turn: 0, glow: phone ? 0.3 : 0.5, push: 0, x: 0.8, y: 0.75 }],
        [at.done() + vh(0.8), { turn: 0, glow: 0.12, push: 0, x: 0.8, y: 0.8 }],
      ];
    };
    ScrollTrigger.addEventListener("refresh", measure);
    measure();
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const go = (k) => gsap.quickTo(L, k, { duration: 1.2, ease: "power3.out" }), x = go("handX"), y = go("handY");
      addEventListener("pointermove", (e) => { x(e.clientX / innerWidth); y(1 - e.clientY / innerHeight); }, { passive: true });
    }
    // While the page rests the light is drawn every second frame, and not at all behind the full video
    const soft = gsap.parseEase("sine.inOut");
    let frame = 0;
    gsap.ticker.add((t) => {
      const y = lenis.scroll;
      if ((!lenis.isScrolling && ++frame % 2) || (at.settled && y > at.live() + 4 && y < at.settled())) return;
      const i = clamp(0, marks.length - 2, marks.findIndex((m) => m[0] > y) - 1 + (y >= marks.at(-1)[0] ? marks.length : 0));
      const [a, from] = marks[i], [b, to] = marks[i + 1], p = soft(clamp(0, 1, mapRange(a, Math.max(b, a + 1), 0, 1, y)));
      for (const k in from) L[k] = interpolate(cut.from ? cut.from[k] : 0, interpolate(from[k], to[k], p), cut.by);
      light.draw(t);
    });
  }

  // The app window and the sheet lean a little towards the pointer
  function lean() {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const turn = (el, k) => gsap.quickTo(el, k, { duration: 1, ease: "power3.out" });
    const ay = turn(".scene", "rotationY"), ax = turn(".scene", "rotationX"), sy = turn(".sheet", "rotationY");
    addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      ay(x * 16); ax(-y * 12); sy(x * 9);
    }, { passive: true });
  }

  // A long way is not rushed past. The page dissolves, the light alone carries over, and the new place comes up in it
  const cut = { by: 1, from: null };
  function leap(to) {
    if (cut.run) cut.run.kill();
    cut.from = { ...L };
    lenis.stop();
    swell();
    cut.run = gsap.timeline({ onComplete: () => { cut.run = null; } })
      .to("main, footer", { opacity: 0, duration: 0.3, ease: "power1.inOut" }, 0)
      .add(() => { lenis.start(); lenis.scrollTo(to, { immediate: true, force: true }); cut.by = 0; }, 0.32)
      .to(cut, { by: 1, duration: 1.1, ease: "sine.inOut" }, 0.33)
      .to("main, footer", { opacity: 1, duration: 0.6, ease: "power1.out", clearProps: "opacity" }, 0.4);
  }

  // Links inside the page glide to where each scene has settled
  const stop = { "#how": () => at.how(), "#live": () => (at.settled || at.live)(), "#download": () => at.done() };
  const goTo = (hash, how) => {
    const el = hash ? document.getElementById(hash.slice(1)) : document.body;
    if (!el) return false;
    const to = !hash ? 0 : stop[hash] ? stop[hash]() : el.getBoundingClientRect().top + lenis.scroll, far = Math.abs(to - lenis.scroll);
    // Already at the downloads, so the three buttons answer the press
    if (hash === "#download" && far < vh(0.3)) { swell(); gsap.fromTo(".downloads .btn", { scale: 0.96 }, { scale: 1, duration: 0.5, stagger: 0.07, clearProps: "scale,transform" }); }
    if (far > vh(3) && !how.immediate) leap(to); else lenis.scrollTo(to, how);
    return true;
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]:not(.skip), header .mark');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (goTo(a.hash, { duration: 1.8, easing: gsap.parseEase("move") })) { e.preventDefault(); history.pushState(null, "", a.hash || location.pathname); }
  });

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([Promise.all([document.fonts.ready, light && light.ready.catch(() => {})]), wait(1500)]).then(() => {
    bar(); hero(); features(); story(); live(); accent(); final(); faq(); lean();
    ScrollTrigger.refresh();
    lenis.resize();
    lights();
    if (location.hash.length > 1) goTo(location.hash, { immediate: true });
  });
})();
