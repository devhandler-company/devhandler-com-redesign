/**
 * Serves a Docs media image as lossless WebP (format=webpll), so slides with
 * text and gradients keep the quality of the stored file. The default
 * pipeline uses lossy WebP (optimize=medium), which bands gradients and
 * softens text edges.
 */
// Phones get 1500 px too: at 2-3x pixel density a 750 px image looks soft.
const WIDTHS = [1500];

export default function losslessPicture(picture, sizes) {
  const image = picture?.querySelector('img');
  if (!image) return;
  const { origin, pathname } = new URL(image.getAttribute('src') || image.src, window.location.href);
  if (!/\/media_[0-9a-f]+\.(jpe?g|png)$/i.test(pathname)) return;
  const fallback = pathname.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
  const srcset = (format) => WIDTHS
    .map((width) => `${origin}${pathname}?width=${width}&format=${format} ${width}w`)
    .join(', ');
  picture.querySelectorAll('source').forEach((source) => source.remove());
  const webp = document.createElement('source');
  webp.type = 'image/webp';
  webp.srcset = srcset('webpll');
  webp.sizes = sizes;
  picture.prepend(webp);
  image.srcset = srcset(fallback);
  image.sizes = sizes;
  image.src = `${origin}${pathname}?width=${WIDTHS[0]}&format=${fallback}`;
}
