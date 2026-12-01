import { createOptimizedPicture } from '../../scripts/aem.js';

function buildLightbox(photos) {
  const dialog = document.createElement('dialog');
  dialog.className = 'gallery-lightbox';
  dialog.setAttribute('aria-label', 'Photo viewer');
  dialog.innerHTML = `
    <button type="button" class="gallery-lightbox-close" aria-label="Close">×</button>
    <button type="button" class="gallery-lightbox-prev" aria-label="Previous photo">‹</button>
    <figure class="gallery-lightbox-figure"><img class="gallery-lightbox-image" alt=""><figcaption class="gallery-lightbox-count"></figcaption></figure>
    <button type="button" class="gallery-lightbox-next" aria-label="Next photo">›</button>`;
  const img = dialog.querySelector('img');
  const count = dialog.querySelector('.gallery-lightbox-count');
  let current = 0;

  const show = (index) => {
    current = (index + photos.length) % photos.length;
    const { src, alt } = photos[current];
    img.src = `${src}?width=2000&format=webply&optimize=medium`;
    img.alt = alt;
    count.textContent = `${current + 1} / ${photos.length}`;
  };

  dialog.querySelector('.gallery-lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.gallery-lightbox-prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.gallery-lightbox-next').addEventListener('click', () => show(current + 1));
  // Click on the backdrop (outside the photo and controls) closes.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  let touchX = null;
  dialog.addEventListener('touchstart', (event) => { touchX = event.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (event) => {
    if (touchX === null) return;
    const delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 40) show(current + (delta < 0 ? 1 : -1));
    touchX = null;
  });

  if (photos.length < 2) {
    dialog.querySelectorAll('.gallery-lightbox-prev, .gallery-lightbox-next').forEach((b) => b.remove());
  }

  dialog.addEventListener('close', () => document.body.classList.remove('gallery-lightbox-open'));
  return {
    dialog,
    open(index) {
      show(index);
      dialog.showModal();
      document.body.classList.add('gallery-lightbox-open');
    },
  };
}

/**
 * Photo mosaic. One authored picture per row (extra cells are ignored).
 * Desktop: bento grid led by a large first photo. Mobile: swipeable strip.
 * Clicking a photo opens it full size in a lightbox.
 */
export default function decorate(block) {
  if (block.querySelector(':scope > ul')) return;
  const images = [...block.querySelectorAll('img')];
  if (!images.length) { block.replaceChildren(); return; }

  // Authors often leave alt text empty in Docs; fall back to the section heading.
  const heading = block.closest('.section')?.querySelector('h1, h2, h3')?.textContent.trim()
    || 'DevHandler team';
  images.forEach((image, index) => {
    if (!image.alt.trim()) image.alt = `${heading}, photo ${index + 1}`;
  });
  const photos = images.map((image) => {
    const url = new URL(image.src, window.location.href);
    return { src: url.pathname, alt: image.alt };
  });
  const lightbox = buildLightbox(photos);

  const list = document.createElement('ul');
  list.className = 'gallery-list';
  images.forEach((image, index) => {
    const item = document.createElement('li');
    item.className = 'gallery-item';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-open';
    button.setAttribute('aria-label', `Open photo ${index + 1}${image.alt ? `: ${image.alt}` : ''}`);
    button.append(createOptimizedPicture(image.src, image.alt, false, [
      { media: '(min-width: 900px)', width: index === 0 ? '1600' : '1000' },
      { width: '750' },
    ]));
    button.addEventListener('click', () => lightbox.open(index));
    item.append(button);
    list.append(item);
  });

  block.classList.add(`gallery-count-${Math.min(images.length, 6)}`);
  block.replaceChildren(list, lightbox.dialog);
}
