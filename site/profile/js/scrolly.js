// Profile story: swap the pinned picture to match the chapter in the middle of
// the screen, and highlight that chapter.
(function () {
  const figures = document.querySelectorAll(".stage [data-figure]");
  const steps = document.querySelectorAll(".steps [data-step]");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const n = entry.target.dataset.step;
      steps.forEach((s) => s.classList.toggle("on", s === entry.target));
      figures.forEach((f) => f.classList.toggle("on", f.dataset.figure === n));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach((s) => observer.observe(s));

  // Respect "reduce motion": keep looping clips paused on their first frame.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll(".stage video").forEach((v) => {
      v.removeAttribute("autoplay");
      v.pause();
    });
  }
})();
