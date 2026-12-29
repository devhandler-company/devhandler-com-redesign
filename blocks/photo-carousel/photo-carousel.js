import { createOptimizedPicture } from '../../scripts/aem.js';

/** Wait for scrolling to settle before syncing the controls with the visible photo. */
const SCROLL_SETTLE_DELAY = 100;

function createArrow(direction, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `photo-carousel-arrow photo-carousel-${direction}`;
  button.setAttribute('aria-label', label);
  return button;
}

function createSlide(image, index, total) {
  const slide = document.createElement('li');
  slide.className = 'photo-carousel-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}`);
  slide.append(createOptimizedPicture(image.src, image.alt, false, [
    { media: '(min-width: 900px)', width: '1800' },
    { width: '900' },
  ]));
  return slide;
}

/**
 * Photo carousel. One authored picture per row; text in the row describes the photo
 * and becomes its alt text when the picture has none.
 * Swipe and trackpad use native scroll snap; arrows, dots, ←/→ keys and a click on
 * a neighbouring photo move it too. It never moves on its own.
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
  track.append(...slides);
  block.replaceChildren(track);
  if (slides.length < 2) {
    block.classList.add('photo-carousel-single');
    return;
  }

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', 'Team photos');
  track.tabIndex = 0;
  track.setAttribute('aria-label', 'Photos, use the left and right arrow keys');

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
  block.append(controls);

  let current = -1;
  const setCurrent = (index) => {
    if (index === current) return;
    const initial = current === -1;
    current = index;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
    dotButtons.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (!initial) status.textContent = `Photo ${index + 1} of ${slides.length}: ${images[index].alt}`;
  };

  const goTo = (index) => {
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
  slides.forEach((slide, index) => slide.addEventListener('click', () => {
    if (index !== current) goTo(index);
  }));
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
  });

  setCurrent(0);
}
