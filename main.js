const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Letters flicker through guesses and settle left to right, the way speech recognition settles on words.
function scramble(el, text, ms = 900, set = (t) => { el.textContent = t; }) {
  if (reduced) { set(text); return; }
  const start = performance.now();
  const tick = (now) => {
    const done = Math.min(1, (now - start) / ms);
    const fixed = Math.floor(done * text.length);
    set([...text].map((c, i) => (i < fixed || " .,".includes(c) ? c : GLYPHS[(Math.random() * 26) | 0])).join(""));
    if (done < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Hero lines resolve one after another on load
const heroText = [];
const walker = document.createTreeWalker(document.getElementById("title"), NodeFilter.SHOW_TEXT);
while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) heroText.push(walker.currentNode);
heroText.forEach((node, i) => {
  const text = node.nodeValue;
  setTimeout(() => scramble(null, text, 800, (t) => { node.nodeValue = t; }), 150 + i * 220);
});

// The arc of screens
const cards = [...document.querySelectorAll(".card")];
const said = document.getElementById("said");
const stage = document.getElementById("stage");
let active = 0;
let timer;

function layout() {
  const n = cards.length;
  const step = Math.min(stage.clientWidth * 0.17, 230);
  cards.forEach((card, i) => {
    let d = i - active;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    const a = Math.abs(d);
    card.style.transform = `translate(-50%, -50%) translateX(${d * step}px) translateZ(${-a * 170}px) rotateY(${-d * 38}deg)`;
    card.style.zIndex = 20 - a;
    card.style.opacity = a > 2 ? 0 : 1;
    card.classList.toggle("on", d === 0);
    card.setAttribute("aria-current", d === 0);
    card.tabIndex = a > 2 ? -1 : 0;
  });
  scramble(said, cards[active].dataset.said, 700);
}
const go = (i) => { active = (i + cards.length) % cards.length; layout(); };
const auto = () => { if (reduced) return; clearInterval(timer); timer = setInterval(() => go(active + 1), 3800); };

cards.forEach((card, i) => card.addEventListener("click", () => { go(i); auto(); }));
document.getElementById("prev").addEventListener("click", () => { go(active - 1); auto(); });
document.getElementById("next").addEventListener("click", () => { go(active + 1); auto(); });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { go(active - 1); auto(); }
  if (e.key === "ArrowRight") { go(active + 1); auto(); }
});
stage.addEventListener("mouseenter", () => clearInterval(timer));
stage.addEventListener("mouseleave", auto);
addEventListener("resize", layout);
layout();
auto();

// Demo video sound
const video = document.getElementById("demo");
const sound = document.getElementById("sound");
if (reduced) video.pause();
sound.addEventListener("click", () => {
  video.muted = !video.muted;
  if (!video.muted) video.play();
  sound.setAttribute("aria-pressed", String(!video.muted));
  sound.textContent = video.muted ? "Turn sound on" : "Turn sound off";
});

// Each section rises in gently the first time it comes into view
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
}, { rootMargin: "0px 0px -12% 0px" });
document.querySelectorAll("main > section:not(.hero)").forEach((s) => { s.classList.add("reveal"); reveal.observe(s); });
