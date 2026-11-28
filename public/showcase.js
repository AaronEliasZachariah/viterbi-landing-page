(() => {
  const video = document.getElementById("editor-loop");
  const toggle = document.getElementById("motion-toggle");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let wantsPlayback = !reducedMotion.matches;
  let inView = true;

  function showState() {
    const playing = !video.paused;
    toggle.classList.toggle("is-playing", playing);
    toggle.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
  }

  function updatePlayback() {
    if (!wantsPlayback || !inView || document.hidden) {
      video.pause();
      return;
    }
    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    video.play().catch(showState);
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    wantsPlayback = video.paused;
    updatePlayback();
  });
  video.addEventListener("play", showState);
  video.addEventListener("pause", showState);
  reducedMotion.addEventListener("change", () => {
    wantsPlayback = !reducedMotion.matches;
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    });
    observer.observe(video);
  } else {
    updatePlayback();
  }
})();
