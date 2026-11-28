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

  art.addEventListener("keydown", event => {
    const steps = {ArrowLeft: [32, 0], ArrowRight: [-32, 0], ArrowUp: [0, 32], ArrowDown: [0, -32]};
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    offset.x += step[0];
    offset.y += step[1];
    updateView();
  });
})();
