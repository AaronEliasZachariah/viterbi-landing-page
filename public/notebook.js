(() => {
  const art = document.getElementById("artboard");
  const camera = document.getElementById("camera");
  const choices = document.getElementById("selected-mark");
  const color = document.getElementById("ink-color");
  const label = document.getElementById("zoom-label");
  const zoomIn = document.getElementById("zoom-in");
  const zoomOut = document.getElementById("zoom-out");
  const marks = new Map(Array.from(art.querySelectorAll("[data-mark]"), mark => [mark.dataset.mark, mark]));
  const inks = {ridge: "#334770", sun: "#df7950", stream: "#576dc4"};
  const zoomLevels = [0.65, 0.8, 1, 1.3, 1.7, 2.25, 3, 4];
  const center = {x: 330, y: 222.5};
  let level = 2;
  let offset = {x: 0, y: 0};
  let drag = null;
  function updateView() {
    const scale = zoomLevels[level];
    camera.setAttribute("transform", "translate(" + offset.x + " " + offset.y + ") scale(" + scale + ")");
    label.textContent = Math.round(scale * 100) + "%";
    zoomIn.disabled = level === zoomLevels.length - 1;
    zoomOut.disabled = level === 0;
  }
  function zoom(step, anchor = center) {
    const next = Math.max(0, Math.min(zoomLevels.length - 1, level + step));
    const ratio = zoomLevels[next] / zoomLevels[level];
    offset = {x: anchor.x - (anchor.x - offset.x) * ratio, y: anchor.y - (anchor.y - offset.y) * ratio};
    level = next;
    updateView();
  }
  function point(event) {
    const p = new DOMPoint(event.clientX, event.clientY);
    return p.matrixTransform(art.getScreenCTM().inverse());
  }
  function selectMark(name) {
    choices.value = name;
    color.value = inks[name];
  }
  choices.addEventListener("change", () => selectMark(choices.value));
  color.addEventListener("input", () => {
    const selected = choices.value;
    inks[selected] = color.value;
    marks.get(selected).style.color = color.value;
  });
  zoomIn.addEventListener("click", () => zoom(1));
  zoomOut.addEventListener("click", () => zoom(-1));
  document.getElementById("reset").addEventListener("click", () => {
    level = 2;
    offset = {x: 0, y: 0};
    updateView();
  });
  art.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, start: point(event), offset: {...offset}, mark: event.target.closest("[data-mark]")?.dataset.mark, moved: false};
    art.setPointerCapture(event.pointerId);
  });
  art.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const p = point(event);
    const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    art.classList.add("dragging");
    offset = {x: drag.offset.x + dx, y: drag.offset.y + dy};
    updateView();
  });
  function stop(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (event.type === "pointerup" && !drag.moved && drag.mark) selectMark(drag.mark);
    drag = null;
    art.classList.remove("dragging");
  }
  art.addEventListener("pointerup", stop);
  art.addEventListener("pointercancel", stop);
  art.addEventListener("lostpointercapture", stop);
  document.querySelector(".study-controls").hidden = false;
  updateView();

  const features = {
    layers: {title:"Keep a sketch underneath.", body:"Select a layer to ink, erase, or move its marks. Other visible layers stay faint while you work. Your exports keep their original colors.", caption:"Drawing layers · Android tablet"},
    colour: {title:"Pick a color by eye or by hex.", body:"Explore swatches around the color wheel, sample ink from your drawing, or enter a precise hex value to match an existing palette.", photo:"media/palette.webp", alt:"Viterbi Ink’s color wheel with swatches around the dial and Palette and Precise modes below.", caption:"Color wheel · Android tablet"},
    library: {title:"Keep a project together.", body:"Group your notebooks in folders and use the previews to find your way back to a sketch, a study guide, or a set of lecture notes.", photo:"media/library.webp", alt:"Viterbi Ink library with folders of handwritten Android canvases.", caption:"Canvas library · Android tablet"}
  };
  const layerImages = {
    ridge: {photo:"media/ridgeline-active.webp", alt:"Viterbi Ink with the ridgeline layer selected and the sunrise faint behind it."},
    sun: {photo:"media/sunrise-active.webp", alt:"The same Viterbi Ink drawing with the sunrise layer selected and the ridgeline faint behind it."}
  };
  let activeLayer = "ridge";
  const layerSwitch = document.getElementById("layer-switch");
  function showImage(image) {
    const shot = document.getElementById("feature-shot");
    shot.src = image.photo;
    shot.alt = image.alt;
  }
  function chooseFeature(name) {
    for (const btn of document.querySelectorAll("[data-feature]")) {
      const selected = name === btn.dataset.feature;
      btn.classList.toggle("current", selected);
      btn.setAttribute("aria-pressed", String(selected));
    }
    const feature = features[name];
    document.getElementById("feature-title").textContent = feature.title;
    document.getElementById("feature-body").textContent = feature.body;
    document.getElementById("feature-caption").textContent = feature.caption;
    layerSwitch.hidden = name !== "layers";
    showImage(name === "layers" ? layerImages[activeLayer] : feature);
  }
  for (const button of document.querySelectorAll("[data-feature]")) {
    button.addEventListener("click", () => chooseFeature(button.dataset.feature));
  }
  for (const button of layerSwitch.querySelectorAll("[data-layer]")) {
    button.addEventListener("click", () => {
      activeLayer = button.dataset.layer;
      for (const other of layerSwitch.querySelectorAll("[data-layer]")) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      showImage(layerImages[activeLayer]);
    });
  }
})();
