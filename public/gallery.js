(() => {
  const gallery = document.querySelector("[data-gallery]");
  const track = gallery.querySelector(".gallery-track");
  const slides = Array.from(track.children);
  if (slides.length < 2) return;

  const controls = gallery.querySelector(".gallery-controls");
  const previous = controls.querySelector("[data-prev]");
  const next = controls.querySelector("[data-next]");
  const count = controls.querySelector(".gallery-count");
  const status = gallery.querySelector(".gallery-status");
  const play = controls.querySelector("[data-play]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let destination = null;
  let displayed = -1;
  let playing = !reducedMotion.matches && "IntersectionObserver" in window;
  let inView = false;
  let hovered = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (playing && inView && !hovered && !document.hidden) {
      timer = setTimeout(() => goTo(currentSlide() + 1), 8000);
    }
  }

  function setPlaying(value) {
    playing = value;
    play.classList.toggle("playing", value);
    const label = value ? "Pause PDF slideshow" : "Play PDF slideshow";
    play.setAttribute("aria-label", label);
    play.title = label;
    schedule();
  }

  function currentSlide() {
    return Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  }

  function update() {
    const current = currentSlide();
    if (displayed === current) return;
    const automatic = playing && destination !== null;
    if (displayed >= 0 && destination === null) setPlaying(false);
    if (destination === current) destination = null;
    previous.setAttribute("aria-disabled", String(current === 0));
    next.setAttribute("aria-disabled", String(current === slides.length - 1));
    count.textContent = (current + 1) + " / " + slides.length;
    if (displayed >= 0 && !automatic) {
      status.textContent = "PDF feature " + (current + 1) + " of " + slides.length + ". " +
        slides[current].querySelector("h3").textContent;
    }
    displayed = current;
    if (current === slides.length - 1) setPlaying(false);
    else schedule();
  }

  function goTo(index, instant = false) {
    destination = Math.max(0, Math.min(slides.length - 1, index));
    track.scrollTo({
      left: destination * track.clientWidth,
      behavior: instant || reducedMotion.matches ? "instant" : "smooth"
    });
  }

  function navigate(index) {
    if (index < 0 || index >= slides.length) return;
    setPlaying(false);
    goTo(index);
  }
  previous.addEventListener("click", () => navigate((destination ?? currentSlide()) - 1));
  next.addEventListener("click", () => navigate((destination ?? currentSlide()) + 1));
  play.addEventListener("click", () => {
    if (!playing && currentSlide() === slides.length - 1) goTo(0, true);
    setPlaying(!playing);
  });
  track.addEventListener("keydown", event => {
    const current = destination ?? currentSlide();
    const positions = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
    if (!Object.hasOwn(positions, event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    navigate(positions[event.key]);
  });
  // A fresh touch or trackpad gesture takes over from an in-flight arrow click.
  track.addEventListener("pointerdown", () => { destination = null; }, { passive: true });
  track.addEventListener("wheel", event => {
    if (event.deltaX || event.shiftKey) destination = null;
  }, { passive: true });
  track.addEventListener("pointerenter", event => { hovered = event.pointerType === "mouse"; schedule(); });
  track.addEventListener("pointerleave", () => { hovered = false; schedule(); });
  gallery.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) setPlaying(false);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .5;
      schedule();
    }, { threshold: [0, .5] }).observe(track);
  } else {
    inView = true;
  }
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", () => setPlaying(false));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  controls.hidden = false;
  gallery.classList.add("has-controls");
  setPlaying(playing);
  update();
})();
