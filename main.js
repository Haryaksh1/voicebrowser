// Nothing moves for people who ask for less motion, or if a library did not load
window.STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger || !window.SplitText || !window.DrawSVGPlugin || !window.CustomEase || !window.Lenis;

if (window.STILL) {
  // The arc of screens, moved by its buttons. motion.js ties it to the scroll instead when motion is welcome
  const cards = [...document.querySelectorAll(".card")];
  const said = document.getElementById("said");
  const stage = document.getElementById("stage");
  let active = 0;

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
    said.textContent = cards[active].dataset.said;
  }
  const go = (i) => { active = (i + cards.length) % cards.length; layout(); };

  cards.forEach((card, i) => card.addEventListener("click", () => { go(i); }));
  document.getElementById("prev").addEventListener("click", () => { go(active - 1); });
  document.getElementById("next").addEventListener("click", () => { go(active + 1); });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { go(active - 1); }
    if (e.key === "ArrowRight") { go(active + 1); }
  });
  addEventListener("resize", layout);
  layout();
}

// Demo video sound
const video = document.getElementById("demo");
const sound = document.getElementById("sound");
if (matchMedia("(prefers-reduced-motion: reduce)").matches) video.pause();
sound.addEventListener("click", () => {
  video.muted = !video.muted;
  if (!video.muted) video.play();
  sound.setAttribute("aria-pressed", String(!video.muted));
  sound.textContent = video.muted ? "Turn sound on" : "Turn sound off";
});

/* The versions menu brings itself fully into view, and closes on a choice, a press outside it, or Escape */
const pick = document.querySelector(".pick");
if (pick) {
  pick.addEventListener("toggle", () => {
    const below = pick.lastElementChild.getBoundingClientRect().bottom + 24 - innerHeight;
    if (!pick.open || below <= 0) return;
    // motion.js holds this section still for a while, so scroll through what is left of that first
    const pin = window.ScrollTrigger?.getAll().find((t) => t.pin?.contains(pick));
    const held = pin ? Math.max(0, pin.end - scrollY) : 0;
    scrollBy({ top: held + below, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".pick summary")) pick.open = false; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pick.open) { pick.open = false; pick.querySelector("summary").focus(); } });
}
