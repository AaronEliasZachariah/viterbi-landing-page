(() => {
  const wideScreen = window.matchMedia("(min-width: 860px) and (min-height: 580px) and (prefers-reduced-motion: no-preference)");
  const stories = Array.from(document.querySelectorAll("[data-scroll-story]"), element => ({
    element,
    scenes: Array.from(element.querySelectorAll(".story-scene")),
    stage: element.querySelector(".story-stage"),
    track: null,
    images: [],
    indicators: [],
    index: -1
  }));
  let scheduled = false;

  function prepareStage(story) {
    const frame = document.createElement("div");
    frame.className = "stage-frame";
    const track = document.createElement("div");
    track.className = "stage-track";
    story.track = track;
    frame.append(track);
    const progress = document.createElement("div");
    progress.className = "stage-progress";
    for (const scene of story.scenes) {
      const image = scene.querySelector("img").cloneNode(false);
      image.alt = "";
      image.className = "stage-image";
      track.append(image);
      story.images.push(image);
      const indicator = document.createElement("i");
      progress.append(indicator);
      story.indicators.push(indicator);
    }
    story.stage.append(frame, progress);
  }

  function showScene(story, index) {
    if (story.index === index) return;
    if (story.index >= 0) {
      story.images[story.index].classList.remove("is-current");
      story.indicators[story.index].classList.remove("is-current");
    }
    story.track.style.transform = "translateX(-" + (100 * index) + "%)";
    story.images[index].classList.add("is-current");
    story.indicators[index].classList.add("is-current");
    story.element.dataset.activeIndex = String(index);
    story.index = index;
  }

  function update() {
    scheduled = false;
    if (!wideScreen.matches) return;
    // Align the picture with the caption opposite its centre, including at either end of the sticky range.
    for (const story of stories) {
      const frame = story.stage.getBoundingClientRect();
      const centre = frame.top + frame.height / 2;
      const next = story.scenes.findIndex(scene => scene.getBoundingClientRect().bottom > centre);
      showScene(story, next < 0 ? story.scenes.length - 1 : next);
    }
  }

  function onScroll() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }

  function setLayout() {
    for (const story of stories) {
      if (wideScreen.matches && !story.images.length) prepareStage(story);
      story.stage.hidden = !wideScreen.matches;
      story.element.classList.toggle("is-tracking", wideScreen.matches);
    }
    if (wideScreen.matches) {
      window.addEventListener("scroll", onScroll, { passive: true });
      update();
    } else {
      window.removeEventListener("scroll", onScroll);
    }
  }

  wideScreen.addEventListener("change", setLayout);
  window.addEventListener("resize", onScroll);
  window.addEventListener("pageshow", onScroll);
  setLayout();
})();
