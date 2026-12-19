(() => {
  const section = document.querySelector('#community');
  const dialog = section.querySelector('#review-dialog');
  if (!dialog.showModal) return; // The full reviews are native scrolling lists without JS.
  const list = dialog.querySelector('.reader-list');
  const scroller = dialog.querySelector('.reader-body');
  const filters = [...dialog.querySelectorAll('[data-filter]')];
  const motion = section.querySelector('#review-motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rails = [...section.querySelectorAll('.review-rail')];
  const items = [...section.querySelectorAll('.review-card')];
  let paused = reduced.matches;
  let inView = false;

  function filterBy(source) {
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === source));
    }
    for (const row of list.children) {
      row.hidden = source !== 'All' && source !== row.dataset.source;
    }
    scroller.scrollTop = 0;
  }

  function openReader(index = 0) {
    if (!list.children.length) {
      const bySource = ['Google Play', 'Discord', 'Email'];
      const ordered = [...items].sort((a, b) =>
        bySource.indexOf(a.dataset.source) - bySource.indexOf(b.dataset.source) ||
        (b.querySelector('time')?.dateTime || '').localeCompare(a.querySelector('time')?.dateTime || ''));
      for (const card of ordered) {
        const row = card.cloneNode(true);
        row.querySelector('button')?.remove();
        row.querySelector('a')?.removeAttribute('tabindex');
        list.append(row);
      }
    }
    filterBy('All');
    dialog.showModal();
    const selected = list.querySelector('[data-review="' + index + '"]');
    if (index) scroller.scrollTop = selected.offsetTop - scroller.offsetTop - 12;
    schedule();
  }

  for (const button of filters) button.addEventListener('click', () => filterBy(button.dataset.filter));
  section.querySelector('#read-reviews').addEventListener('click', () => openReader());
  dialog.querySelector('.reader-head button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    for (const rail of tracks) rail.hovered = rail.element.matches(':hover') && matchMedia('(hover: hover)').matches;
    schedule();
  });

  section.classList.add('rolling');
  section.querySelector('.review-controls').hidden = false;
  const more = document.createElement('button');
  more.className = 'review-more';
  more.type = 'button';
  more.textContent = 'Read more';
  // One keyboard stop per rail. Enter opens its first fully visible review.
  more.tabIndex = -1;
  items.forEach((card, index) => {
    card.dataset.review = String(index);
    card.querySelector('.review-author').before(more.cloneNode(true));
    const source = card.querySelector('a');
    if (source) source.tabIndex = -1;
  });

  function initRail(element) {
    const set = element.querySelector('.review-set');
    const duplicate = set.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    element.append(duplicate);
    const backwards = element.hasAttribute('data-reverse');
    const track = {element, set, duplicate, backwards, hovered:false, held:false, keyboard:false, period:0, position:0};
    // Listen on the entire row, including the space around and between reviews.
    element.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        track.hovered = true;
        schedule();
      }
    });
    element.addEventListener('pointerleave', () => {
      track.hovered = false;
      schedule();
    });
    element.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') {
        track.held = true;
        schedule();
      }
    });
    const release = () => {
      if (track.held) {
        track.held = false;
        track.position = element.scrollLeft;
        schedule();
      }
    };
    element.addEventListener('touchend', release, {passive:true});
    element.addEventListener('touchcancel', release, {passive:true});
    element.addEventListener('focusin', () => {
      track.keyboard = element.matches(':focus-visible');
      schedule();
    });
    element.addEventListener('focusout', () => {
      track.keyboard = false;
      schedule();
    });
    element.addEventListener('click', event => {
      const card = event.target.closest('.review-card');
      if (card && !event.target.closest('a')) openReader(+card.dataset.review);
    });
    element.addEventListener('keydown', e => {
      if (e.target !== element) return;
      if (e.key === 'Enter') {
        const first = [...element.querySelectorAll('.review-card')].find(c => c.getBoundingClientRect().left >= 0);
        if (first) openReader(+first.dataset.review);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        track.keyboard = true;
        const distance = track.period / set.children.length;
        track.position = (element.scrollLeft + (e.key === 'ArrowRight' ? distance : -distance) + track.period) % track.period;
        element.scrollLeft = track.position;
        schedule();
      }
    });
    return track;
  }

  const tracks = rails.map(initRail);
  function measure() {
    for (const track of tracks) {
      const {set, duplicate, element, backwards, period} = track;
      const next = set.getBoundingClientRect().width;
      const pitch = next / set.children.length;
      // Preserve the same fractional card across a resize.
      track.position = period ? element.scrollLeft * next / period : backwards ? next - pitch * .18 : 0;
      track.period = next;
      track.velocity = pitch * (backwards ? -1 : 1) * 7 / 40000;
      element.scrollLeft = track.position;
      const overflow = [...set.querySelectorAll('blockquote, p')].map(p => p.scrollHeight > p.clientHeight + 1);
      for (const group of [set, duplicate]) {
        group.querySelectorAll('.review-more').forEach((button,i) => { button.hidden = !overflow[i]; });
      }
    }
  }
  measure();
  const sizing = new ResizeObserver(measure);
  for (const {set} of tracks) sizing.observe(set);
  document.fonts.ready.then(measure);

  let frame, previous;
  const canMove = t => !t.hovered && !t.keyboard && !t.held;
  function animate(time) {
    const elapsed = Math.min(64, time - (previous ?? time));
    previous = time;
    for (const track of tracks) {
      if (!canMove(track) || !track.period) continue;
      const {element, period} = track;
      // Follow manual scrolling and keep subpixel progress between browser paints.
      if (Math.abs(element.scrollLeft - track.position) > 1) track.position = element.scrollLeft;
      track.position = (track.position + track.velocity * elapsed + period) % period;
      element.scrollLeft = track.position;
    }
    frame = requestAnimationFrame(animate);
  }
  function schedule() {
    const running = !paused && inView && !document.hidden && !dialog.open && tracks.some(canMove);
    if (!running) {
      cancelAnimationFrame(frame);
      frame = previous = undefined;
    } else if (frame === undefined) {
      frame = requestAnimationFrame(animate);
    }
  }
  function setPaused(value) {
    paused = value;
    motion.classList.toggle('paused', value);
    motion.textContent = value ? 'Play' : 'Pause';
    motion.setAttribute('aria-label', motion.textContent + ' scrolling reviews');
    schedule();
  }
  motion.addEventListener('click', () => setPaused(!paused));
  reduced.addEventListener('change', () => setPaused(reduced.matches));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(section);
  setPaused(paused);
})();
