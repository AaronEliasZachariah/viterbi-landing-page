const views = {
  orbit: {caption: "Across the rings", scale: "1×", alt: "A pale ringed planet with swirling bands of ink and a small blue ice moon on its right."},
  moon: {caption: "The ice moon", scale: "9.4×", alt: "A fissured blue moon with a dark caldera, beside the sweeping rings of its planet."},
  basin: {caption: "A light in the crater", scale: "112×", alt: "A cluster of lit glasshouses sits on the floor of the ice moon’s crater."},
  poppy: {caption: "Under glass", scale: "1,688×", alt: "A coral poppy grows inside a circular conservatory window."},
  dew: {caption: "The sky in a drop", scale: "26,212×", alt: "The ringed planet appears again, reflected in a drop of water on the poppy petal."}
};
const image = document.getElementById("hero-image");
const stops = document.querySelectorAll("[data-stop]");
for (const stop of stops) {
  stop.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const name = stop.dataset.stop;
    const view = views[name];
    for (const other of stops) other.removeAttribute("aria-current");
    stop.setAttribute("aria-current", "true");
    if (name === "orbit") image.srcset = "media/lantern-orbit-small.webp 720w, media/lantern-orbit.webp 1280w";
    else image.removeAttribute("srcset");
    image.closest("figure").classList.toggle("detail-view", name !== "orbit");
    image.src = stop.href;
    image.alt = view.alt;
    document.getElementById("view-caption").textContent = view.caption;
    document.getElementById("view-scale").textContent = view.scale;
  });
}

const film = document.getElementById("film");
const player = film.querySelector("video");
const watch = document.getElementById("watch-film");
if (typeof film.showModal === "function") {
  watch.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (!player.hasAttribute("src")) player.src = watch.href;
    film.showModal();
    player.play().catch(() => { /* Native controls remain available. */ });
  });
  document.getElementById("close-film").addEventListener("click", () => film.close());
  film.addEventListener("click", event => {
    if (event.target !== film) return;
    const rect = film.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) film.close();
  });
  film.addEventListener("close", () => {
    player.pause();
    watch.focus({preventScroll: true});
  });
}

const tools = {
  mapping: {
    title: "Give each idea a branch.",
    description: "Start with a question, then branch into examples, diagrams and equations. Bookmark a detail to find it again at revision time.",
    caption: "Linear algebra · Handwritten mind map",
    image: "mind-map-desk.webp", full: "mind-map.webp",
    alt: "A black tablet displays a handwritten linear algebra mind map, with a black S Pen beside it on pale graph paper."
  },
  pdf: {
    title: "Write where the question is.",
    description: "Import the pages of a PDF, work through an equation in the margin and keep your working beside the original question.",
    caption: "Maths assignment · PDF annotation",
    image: "pdf-notes.webp",
    alt: "A maths assignment open in Viterbi Ink, with handwritten answers and curves drawn over its pages."
  },
  layers: {
    title: "Keep the sketch underneath.",
    description: "Ink on one layer while the other stays faint. Switch between the ridge and the sunrise to see each set of strokes in isolation.",
    caption: "Alpine ridge · Drawing layers"
  },
  colour: {
    title: "Find the shade you had in mind.",
    description: "Choose a swatch from the wheel, sample existing ink or enter a hex value when you need the same shade again.",
    caption: "Colour wheel · Palette and Precise modes",
    image: "palette.webp",
    alt: "Viterbi Ink’s colour picker, with concentric rows of named swatches and a selected colour at the centre."
  },
  library: {
    title: "Find your way back to a project.",
    description: "Group notebooks in folders and browse their previews to reopen a sketch, a study guide or a set of lecture notes.",
    caption: "Canvas library · Notebooks and folders",
    image: "library.webp",
    alt: "The Viterbi Ink library showing folders and thumbnails of handwritten canvases on an Android tablet."
  }
};
const layers = {
  ridge: {image: "ridgeline-active.webp", alt: "The ridgeline layer is selected and the sunrise is faint behind it."},
  sun: {image: "sunrise-active.webp", alt: "The sunrise layer is selected while the ridgeline stays faint behind it."}
};
const toolButtons = document.querySelectorAll("[data-tool]");
const layerButtons = document.querySelectorAll("[data-layer]");
const toolImage = document.getElementById("tool-image");
let activeLayer = "ridge";
function showToolImage(item) {
  toolImage.src = "media/" + item.image;
  toolImage.alt = item.alt;
  document.getElementById("tool-full").href = "media/" + (item.full || item.image);
}
function setPressed(buttons, active) {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === active));
}
for (const button of toolButtons) {
  button.addEventListener("click", () => {
    const name = button.dataset.tool;
    const tool = tools[name];
    setPressed(toolButtons, button);
    document.getElementById("layer-switch").hidden = name !== "layers";
    document.getElementById("tool-title").textContent = tool.title;
    document.getElementById("tool-description").textContent = tool.description;
    document.getElementById("tool-caption").textContent = tool.caption;
    showToolImage(name === "layers" ? layers[activeLayer] : tool);
  });
}
for (const button of layerButtons) {
  button.addEventListener("click", () => {
    activeLayer = button.dataset.layer;
    setPressed(layerButtons, button);
    showToolImage(layers[activeLayer]);
  });
}
document.querySelector(".tool-tabs").hidden = false;
