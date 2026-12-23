// Nothing moves for people who ask for less motion, or if a library did not load
window.STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger || !window.Lenis;

// Demo video. It plays only while it can be seen
const video = document.getElementById("demo");
const sound = document.getElementById("sound");
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { video.controls = true; sound.hidden = true; }
else new IntersectionObserver(([e]) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }, { threshold: 0.2 }).observe(video);
sound.addEventListener("click", () => {
  video.muted = !video.muted;
  if (!video.muted) video.play();
  sound.setAttribute("aria-pressed", String(!video.muted));
  sound.textContent = video.muted ? "Turn sound on" : "Turn sound off";
});

/* The versions menu brings itself fully into view, and closes on a choice, a press outside it, or Escape */
const pick = document.querySelector(".pick");
pick.addEventListener("toggle", () => {
  const below = pick.lastElementChild.getBoundingClientRect().bottom + 24 - innerHeight;
  if (pick.open && below > 0) scrollBy({ top: below, behavior: window.STILL ? "instant" : "smooth" });
});
document.addEventListener("click", (e) => { if (!e.target.closest(".pick summary")) pick.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pick.open) { pick.open = false; pick.querySelector("summary").focus(); } });
