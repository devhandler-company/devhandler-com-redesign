import { createOptimizedPicture } from '../../scripts/aem.js';

/** Wait for scrolling to settle before syncing the controls with the visible photo. */
const SCROLL_SETTLE_DELAY = 100;
/** Horizontal finger travel, in CSS pixels, that changes the photo in the viewer. */
const SWIPE_DISTANCE = 40;

function createArrow(direction, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `photo-carousel-arrow photo-carousel-${direction}`;
  button.setAttribute('aria-label', label);
  return button;
}

/**
 * Full-size viewer over the page. `onClose` receives the photo last shown, so the
 * carousel can move to it.
 */
function createViewer(images, onClose) {
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-carousel-viewer';
  dialog.setAttribute('aria-label', 'Photo viewer');
  const image = document.createElement('img');
  image.className = 'photo-carousel-viewer-image';
  const count = document.createElement('p');
  count.className = 'photo-carousel-viewer-count';
  count.setAttribute('aria-live', 'polite');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'photo-carousel-viewer-close';
  close.setAttribute('aria-label', 'Close');
  dialog.append(close, image, count);

  let current = 0;
  const show = (index) => {
    current = (index + images.length) % images.length;
    const { pathname } = new URL(images[current].src, window.location.href);
    image.src = `${pathname}?width=2400&format=webply&optimize=medium`;
    image.alt = images[current].alt;
    count.textContent = `${current + 1} / ${images.length}`;
  };

  if (images.length > 1) {
    const previous = createArrow('prev', 'Previous photo');
    const next = createArrow('next', 'Next photo');
    previous.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    dialog.append(previous, next);
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(current - 1);
      if (event.key === 'ArrowRight') show(current + 1);
    });

    let touchX = null;
    dialog.addEventListener('touchstart', (event) => {
      // Two fingers are a pinch zoom, not a swipe.
      touchX = event.touches.length === 1 ? event.touches[0].clientX : null;
    }, { passive: true });
    dialog.addEventListener('touchend', (event) => {
      if (touchX === null || window.visualViewport?.scale > 1) return;
      const delta = event.changedTouches[0].clientX - touchX;
      if (Math.abs(delta) > SWIPE_DISTANCE) show(current + (delta < 0 ? 1 : -1));
      touchX = null;
    });
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('photo-carousel-viewer-open');
    onClose(current);
  });

  return {
    dialog,
    open(index) {
      show(index);
      dialog.showModal();
      document.body.classList.add('photo-carousel-viewer-open');
    },
  };
}

function createSlide(image, index, total) {
  const slide = document.createElement('li');
  slide.className = 'photo-carousel-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}`);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'photo-carousel-open';
  button.setAttribute('aria-label', `Enlarge photo ${index + 1}: ${image.alt}`);
  button.append(createOptimizedPicture(image.src, image.alt, false, [
    { media: '(min-width: 900px)', width: '1800' },
    { width: '900' },
  ]));
  slide.append(button);
  return slide;
}

/**
 * Photo carousel. One authored picture per row; text in the row describes the photo
 * and becomes its alt text when the picture has none.
 * Swipe and trackpad use native scroll snap; arrows, dots and ←/→ keys move it too.
 * It never moves on its own. Clicking a photo opens it full size in a viewer.
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .photo-carousel-track')) return;
  const images = [...block.querySelectorAll('img')];
  if (!images.length) { block.replaceChildren(); return; }

  // Alt text: the picture's own, then the text in its row, then the section heading.
  const heading = block.closest('.section')?.querySelector('h1, h2, h3')?.textContent.trim()
    || 'DevHandler team';
  images.forEach((image, index) => {
    if (image.alt.trim()) return;
    const row = [...block.children].find((child) => child.contains(image));
    const description = row?.textContent.trim().replace(/\s+/g, ' ');
    image.alt = description || `${heading}, photo ${index + 1}`;
  });

  const track = document.createElement('ul');
  track.className = 'photo-carousel-track';
  const slides = images.map((image, index) => createSlide(image, index, images.length));
  const openButtons = slides.map((slide) => slide.querySelector('.photo-carousel-open'));
  track.append(...slides);

  let goTo;
  const viewer = createViewer(images, (index) => {
    goTo?.(index);
    openButtons[index].focus({ preventScroll: true });
  });
  openButtons.forEach((button, index) => button.addEventListener('click', () => viewer.open(index)));

  block.replaceChildren(track, viewer.dialog);
  if (slides.length < 2) {
    block.classList.add('photo-carousel-single');
    return;
  }

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', 'Team photos');

  const controls = document.createElement('div');
  controls.className = 'photo-carousel-controls';
  const dots = document.createElement('div');
  dots.className = 'photo-carousel-dots';
  const dotButtons = slides.map((slide, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'photo-carousel-dot';
    dot.setAttribute('aria-label', `Show photo ${index + 1} of ${slides.length}`);
    return dot;
  });
  dots.append(...dotButtons);
  const previous = createArrow('prev', 'Previous photo');
  const next = createArrow('next', 'Next photo');
  const status = document.createElement('p');
  status.className = 'photo-carousel-status';
  status.setAttribute('aria-live', 'polite');
  controls.append(dots, previous, next, status);
  track.after(controls);

  let current = -1;
  const setCurrent = (index) => {
    if (index === current) return;
    const initial = current === -1;
    current = index;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
    // One tab stop for the photos; ←/→ move between them.
    openButtons.forEach((button, i) => { button.tabIndex = i === index ? 0 : -1; });
    dotButtons.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (!initial) status.textContent = `Photo ${index + 1} of ${slides.length}: ${images[index].alt}`;
  };

  goTo = (index) => {
    const target = (index + slides.length) % slides.length;
    const slide = slides[target];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCurrent(target);
    track.scrollTo({
      left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  };

  const syncFromScroll = () => {
    const center = track.scrollLeft + track.clientWidth / 2;
    const distances = slides
      .map((slide) => Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center));
    setCurrent(distances.indexOf(Math.min(...distances)));
  };

  let settleTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(syncFromScroll, SCROLL_SETTLE_DELAY);
  }, { passive: true });

  previous.addEventListener('click', () => goTo(current - 1));
  next.addEventListener('click', () => goTo(current + 1));
  dotButtons.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
    openButtons[current].focus({ preventScroll: true });
  });

  setCurrent(0);
}
