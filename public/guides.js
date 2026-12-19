const toggle = document.querySelector('.detail-button');
const example = document.getElementById(toggle.getAttribute('aria-controls'));
const initialLabel = toggle.textContent;
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const changed = example.classList.toggle('is-changed');
  toggle.textContent = changed ? toggle.dataset.reset : initialLabel;
});
