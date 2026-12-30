import { createOptimizedPicture, loadScript } from '../../scripts/aem.js';
import losslessPicture from '../../scripts/lossless-picture.js';

/** Native Docs paragraphs and soft breaks must separate words in plain-text cells. */
function cellText(cell) {
  if (!cell) return '';
  const copy = cell.cloneNode(true);
  copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  copy.querySelectorAll('p').forEach((paragraph) => paragraph.after(' '));
  return copy.textContent.trim().replace(/\s+/g, ' ');
}

/* Official Clutch review badge ("widget type 2"), dark variant for the dark hero card. */
const CLUTCH_WIDGET = {
  url: 'https://widget.clutch.co',
  widgetType: '2',
  height: '45',
  nofollow: 'false',
  expandifr: 'true',
  scale: '100',
  darkbg: '1',
  clutchcompanyId: '2366887',
};
const CLUTCH_WIDGET_WIDTH = 190;

/**
 * Overlays the live Clutch badge on an authored Clutch Trust card once the page has loaded.
 * The authored logo, title and rating stay in the DOM and remain visible until the widget's
 * iframe has loaded, so a blocked or failed third-party script leaves the static card intact.
 */
function decorateClutchWidget(item) {
  const widget = document.createElement('div');
  widget.className = 'clutch-widget hero-trust-widget';
  Object.entries(CLUTCH_WIDGET).forEach(([key, value]) => { widget.dataset[key] = value; });
  item.append(widget);

  const fit = () => {
    const { paddingLeft, paddingRight } = getComputedStyle(item);
    const room = item.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    widget.style.setProperty('--hero-trust-widget-left', paddingLeft);
    widget.style.setProperty('--hero-trust-widget-scale', Math.min(1, room / CLUTCH_WIDGET_WIDTH).toFixed(3));
  };

  const start = () => loadScript('https://widget.clutch.co/static/js/widget.js').then(() => {
    window.CLUTCHCO?.Init?.();
    const frame = widget.querySelector('iframe');
    if (!frame) return;
    // widget.js keeps rewriting the iframe title with resize messages; give it a stable name.
    frame.setAttribute('aria-label', 'DevHandler reviews on Clutch');
    frame.addEventListener('load', () => {
      fit();
      if (window.ResizeObserver) new ResizeObserver(fit).observe(item);
      item.classList.add('hero-trust-live');
    }, { once: true });
  }).catch(() => widget.remove());

  // Keep the third-party script off the critical path, like the contour field.
  const idle = () => (window.requestIdleCallback || window.setTimeout)(start, { timeout: 3000 });
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

const VIDEO_TYPES = { webm: 'video/webm', mp4: 'video/mp4' };

/** Take authored links to .mp4/.webm files out of the Image row. */
function takeVideoSources(media) {
  const sources = [];
  media.querySelectorAll('p').forEach((paragraph) => {
    if (paragraph.querySelector('img')) return;
    const text = paragraph.textContent.trim();
    const href = paragraph.querySelector('a[href]')?.getAttribute('href')?.trim()
      || (/^(https?:\/\/|\/(?!\/))\S+$/.test(text) ? text : '');
    const extension = href.match(/\.(webm|mp4)(?:[?#].*)?$/i)?.[1].toLowerCase();
    if (!extension) return;
    try {
      if (!['http:', 'https:'].includes(new URL(href, document.baseURI).protocol)) return;
    } catch { return; }
    sources.push({ href, type: VIDEO_TYPES[extension] });
    paragraph.remove();
  });
  return sources;
}

/**
 * Loop the authored animation above the poster. The poster stays the LCP image and the
 * fallback; the video loads only while visible and is skipped for reduced motion or Save-Data.
 */
function attachVideo(media, sources) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!sources.length || reduced || navigator.connection?.saveData) return;
  const frame = media.querySelector('p') || media.appendChild(document.createElement('p'));
  const alt = frame.querySelector('img')?.alt.trim();
  if (!frame.querySelector('img')) frame.classList.add('hero-video-only');
  const video = document.createElement('video');
  video.className = 'hero-video';
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'none';
  video.tabIndex = -1;
  if (alt) {
    video.setAttribute('role', 'img');
    video.setAttribute('aria-label', alt);
  } else video.setAttribute('aria-hidden', 'true');
  video.addEventListener('playing', () => frame.classList.add('is-playing'));
  frame.append(video);

  let loaded = false;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      video.pause();
      return;
    }
    if (!loaded) {
      loaded = true;
      sources.forEach(({ href, type }) => {
        const source = document.createElement('source');
        source.src = href;
        source.type = type;
        video.append(source);
      });
      // Every source failed: keep the poster.
      video.lastElementChild.addEventListener('error', () => video.remove());
      video.load();
    }
    video.play().catch(() => { /* Autoplay declined: the poster remains. */ });
  }).observe(frame);
}

/** Keep the value, label and optional explanation together in the reading order. */
function appendStat(list, value, label, detail = '') {
  if (!value || !label) return;
  const item = document.createElement('div');
  item.className = 'hero-stat';
  const term = document.createElement('dt');
  term.textContent = label;
  const description = document.createElement('dd');
  const number = document.createElement('span');
  number.className = 'hero-stat-value';
  number.textContent = value;
  description.append(number);
  if (detail) {
    const explanation = document.createElement('span');
    explanation.className = 'hero-stat-detail';
    explanation.textContent = detail;
    description.append(explanation);
  }
  item.append(term, description);
  list.append(item);
}

/** One authored hero, with layout differences handled by CSS. */
export default function decorate(block) {
  const textHero = ['services', 'blog', 'about'].some((name) => block.classList.contains(name));
  const caseStudy = block.classList.contains('case');
  const article = block.classList.contains('blog') && block.classList.contains('article');
  if (!block.classList.contains('home') && !textHero && !caseStudy) return;
  if (block.querySelector(':scope > .hero-content')) return;

  const content = document.createElement('div');
  content.className = 'hero-content';
  const eyebrow = document.createElement('p');
  eyebrow.className = 'hero-eyebrow';
  const background = document.createElement('div');
  background.className = 'hero-background';
  const badges = document.createElement('div');
  badges.className = 'hero-badges';
  const trust = document.createElement('ul');
  const stats = document.createElement('dl');
  stats.className = 'hero-stats';
  const media = document.createElement('div');
  media.className = 'hero-media';
  const metadata = document.createElement('div');
  metadata.className = 'hero-metadata';
  const tags = document.createElement('ul');
  tags.className = 'hero-tags';
  tags.setAttribute('role', 'list');
  const breadcrumbs = document.createElement('nav');
  breadcrumbs.className = 'hero-breadcrumbs';
  breadcrumbs.setAttribute('aria-label', 'Breadcrumb');
  trust.className = 'hero-trust';
  // Preserve list semantics in Safari when CSS removes the list markers.
  trust.setAttribute('role', 'list');
  let legacy = true;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const label = cells.length > 1 ? cells[0].textContent.trim().replace(/\s+/g, ' ').toLowerCase() : '';
    const targets = { background, content, badges };
    if (caseStudy || article) targets.image = media;
    if (article) targets.metadata = metadata;
    if ((textHero || caseStudy) && label === 'breadcrumbs') {
      legacy = false;
      const list = document.createElement('ol');
      list.setAttribute('role', 'list');
      cells.slice(1).forEach((cell) => {
        let entries = cell.children.length ? [...cell.children] : [cell];
        if (cell.querySelector('li')) entries = [...cell.querySelectorAll('li')];
        entries.forEach((entry) => {
          if (!entry.textContent.trim()) return;
          const item = document.createElement('li');
          item.append(...entry.childNodes);
          list.append(item);
        });
      });
      list.lastElementChild?.setAttribute('aria-current', 'page');
      list.querySelectorAll('a').forEach((link) => {
        const href = link.getAttribute('href')?.trim();
        let safe = false;
        try {
          safe = Boolean(href) && !(/^https?:/i.test(href) && !/^https?:\/\/[^/\s?#]/i.test(href))
            && ['http:', 'https:'].includes(new URL(href, document.baseURI).protocol);
        } catch { /* Incomplete crumbs remain readable without a link. */ }
        if (!safe) link.replaceWith(...link.childNodes);
      });
      breadcrumbs.append(list);
    } else if ((textHero || caseStudy) && label === 'eyebrow') {
      legacy = false;
      eyebrow.textContent = cells.slice(1).map((cell) => cell.textContent.trim()).join(' ');
    } else if (caseStudy && label === 'tags') {
      legacy = false;
      cells.slice(1).forEach((cell) => {
        const items = cell.querySelectorAll('li');
        const entries = items.length ? items : cell.querySelectorAll('p');
        (entries.length ? [...entries] : [cell]).forEach((entry) => {
          if (!entry.textContent.trim()) return;
          const item = document.createElement('li');
          item.textContent = entry.textContent.trim();
          tags.append(item);
        });
      });
    } else if (block.classList.contains('home')
      && (label === 'stat' || (cells.length === 1 && cellText(cells[0]).toLowerCase() === 'stat'))) {
      legacy = false;
      const detail = cells.slice(3).map(cellText).filter(Boolean).join(' ');
      appendStat(stats, cellText(cells[1]), cellText(cells[2]), detail);
    } else if (Object.hasOwn(targets, label)) {
      legacy = false;
      cells.slice(1).forEach((cell) => targets[label].append(...cell.childNodes));
    } else if (label === 'trust' || label === 'trust (desktop)') {
      legacy = false;
      const item = document.createElement('li');
      if (label === 'trust (desktop)') item.className = 'hero-trust-desktop';
      cells.slice(1).forEach((cell) => item.append(...cell.childNodes));
      // A paragraph holding only an image path (/blocks/.../badge.webp) becomes a picture.
      item.querySelectorAll(':scope > p').forEach((para) => {
        const path = para.textContent.trim();
        if (!para.querySelector('img') && /^\/(?!\/)\S+\.(?:jpe?g|png|webp|avif|svg)$/i.test(path)) {
          para.replaceChildren(createOptimizedPicture(path, '', false, [{ width: '240' }]));
        }
      });
      // Existing home documents put "25+ projects" etc. in bold Trust titles.
      const title = item.querySelector('strong');
      const metric = block.classList.contains('home')
        && cellText(title).match(/^(\d[\d.,]*[+%]?)\s+(.+)$/);
      if (metric) {
        const detail = item.cloneNode(true);
        detail.querySelector('strong').remove();
        appendStat(stats, metric[1], metric[2], cellText(detail));
      } else if (item.textContent.trim() || item.querySelector('img')) trust.append(item);
    } else {
      // Retain the original single-cell EDS hero and unknown authored content.
      cells.forEach((cell) => content.append(...cell.childNodes));
    }
  });

  // The Adobe partner badge already shows the brand and partner level, so it replaces the whole
  // Adobe Trust card (logo, bold title and description) on every hero variant.
  trust.querySelectorAll(':scope > li').forEach((item) => {
    const title = cellText(item.querySelector('strong')).toLowerCase();
    const adobeLogo = [...item.querySelectorAll('img')]
      .some((image) => /badge-adobe|adobe-partner/i.test(image.getAttribute('src') || ''));
    if (title !== 'adobe' && !adobeLogo) return;
    item.classList.add('hero-trust-badge');
    item.replaceChildren(createOptimizedPicture(
      '/blocks/hero/badge-adobe-silver.webp',
      'Adobe Silver Solution Partner, Specialized: Adobe Experience Manager Sites',
      false,
      [{ width: '326' }],
    ));
  });

  if (block.classList.contains('home')) {
    const heading = content.querySelector('h1');
    const lastBreak = [...(heading?.querySelectorAll('br') || [])].at(-1);
    if (lastBreak) {
      const lastLine = document.createElement('span');
      lastLine.className = 'hero-lastline';
      while (lastBreak.nextSibling) lastLine.append(lastBreak.nextSibling);
      lastBreak.replaceWith(lastLine);
    }
  }

  // A single-cell legacy hero puts its background before the heading.
  if (legacy && !background.hasChildNodes() && content.firstElementChild?.querySelector('picture')) {
    background.append(content.firstElementChild.querySelector('picture'));
  }

  const backgroundLink = background.querySelector('a[href]');
  const authoredImage = background.querySelector('img');
  const path = background.textContent.trim();
  const plainURL = /^(https?:\/\/|\/(?!\/))\S+$/.test(path) ? path : '';
  const url = authoredImage?.src || backgroundLink?.href || plainURL;
  const backgroundImage = url ? authoredImage || document.createElement('img') : null;
  if (backgroundImage) {
    const picture = document.createElement('picture');
    const emptyImage = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')}`;
    // A URL row avoids the HTML preload scanner fetching a desktop image on mobile.
    const mobile = document.createElement('source');
    mobile.media = '(width < 900px)';
    mobile.srcset = emptyImage;
    picture.append(mobile);
    authoredImage?.closest('picture')?.querySelectorAll('source').forEach((source) => {
      picture.append(source);
    });
    const desktop = document.createElement('source');
    desktop.media = '(width >= 900px)';
    desktop.srcset = url;
    picture.append(desktop);
    backgroundImage.removeAttribute('srcset');
    backgroundImage.src = emptyImage;
    backgroundImage.alt = '';
    backgroundImage.loading = 'eager';
    backgroundImage.setAttribute('fetchpriority', 'high');
    background.setAttribute('aria-hidden', 'true');
    picture.append(backgroundImage);
    background.replaceChildren(picture);
  }

  [content, badges, trust, media, metadata].flatMap((container) => [...container.querySelectorAll('a[href]')])
    .forEach((link) => {
      const href = link.getAttribute('href')?.trim();
      let safe = false;
      try {
        safe = Boolean(href) && !(/^https?:/i.test(href) && !/^https?:\/\/[^/\s?#]/i.test(href))
          && ['http:', 'https:', 'mailto:', 'tel:'].includes(new URL(href, document.baseURI).protocol);
      } catch { /* Invalid authored destinations remain readable without a link. */ }
      if (!safe) link.replaceWith(...link.childNodes);
    });

  const actions = document.createElement('div');
  actions.className = 'hero-actions';
  content.querySelectorAll('p').forEach((paragraph) => {
    const links = [...paragraph.querySelectorAll('a[href]')];
    const text = links.map((link) => link.textContent.trim()).join('');
    if (links.length && text && paragraph.textContent.replace(/\s/g, '') === text.replace(/\s/g, '')) {
      links.forEach((link) => {
        if (!link.textContent.trim()) return;
        const primary = link.classList.contains('primary')
          || link.classList.contains('accent') || Boolean(link.closest('strong') || link.querySelector('strong'));
        if (textHero || caseStudy || block.classList.contains('home')) {
          link.querySelectorAll('strong, em').forEach((format) => format.replaceWith(...format.childNodes));
        }
        link.classList.add('button', primary ? 'primary' : 'secondary');
        actions.append(link);
      });
      paragraph.remove();
    }
  });
  content.querySelectorAll('p').forEach((p) => {
    if (!p.textContent.trim() && !p.querySelector('img')) p.remove();
  });
  if (tags.hasChildNodes()) content.append(tags);
  if (actions.hasChildNodes()) content.append(actions);
  if (eyebrow.textContent.trim()) content.prepend(eyebrow);
  if (breadcrumbs.textContent.trim()) content.prepend(breadcrumbs);
  if (article && metadata.hasChildNodes()) content.append(metadata);

  badges.querySelectorAll('img').forEach((image) => { image.loading = 'eager'; });
  block.replaceChildren();
  block.append(content);
  if (article && media.hasChildNodes()) {
    media.querySelectorAll('picture').forEach((picture) => {
      losslessPicture(picture, '(min-width: 1232px) 1200px, 100vw');
    });
    media.querySelectorAll('img').forEach((image) => {
      image.loading = 'eager';
      image.setAttribute('fetchpriority', 'high');
    });
    content.append(media);
  }
  const videoSources = caseStudy ? takeVideoSources(media) : [];
  if (caseStudy && (media.hasChildNodes() || videoSources.length
    || block.classList.contains('placeholder-media'))) {
    const eager = window.matchMedia('(min-width: 900px)').matches;
    media.querySelectorAll('img').forEach((image) => {
      const picture = createOptimizedPicture(image.src, image.alt, eager, [
        { media: '(min-width: 900px)', width: '450' }, { width: '400' },
      ]);
      picture.querySelector('img').setAttribute('fetchpriority', eager ? 'high' : 'auto');
      (image.closest('picture') || image).replaceWith(picture);
    });
    attachVideo(media, videoSources);
    block.append(media);
  }
  if (badges.textContent.trim() || badges.querySelector('img')) block.append(badges);
  if (stats.hasChildNodes()) {
    const proof = document.createElement('div');
    proof.className = 'hero-proof';
    stats.style.setProperty('--hero-stat-columns', Math.min(3, stats.children.length));
    proof.append(stats);
    if (trust.hasChildNodes()) {
      trust.querySelectorAll(':scope > li').forEach((item) => {
        const title = cellText(item.querySelector('strong')).toLowerCase();
        const logo = title === 'clutch' && 'badge-clutch.webp';
        if (logo && !item.querySelector('img')) {
          // The adjacent authored title supplies the accessible name of this logo.
          item.prepend(createOptimizedPicture(`/blocks/hero/${logo}`, '', false, [{ width: '120' }]));
        }
        item.querySelectorAll(':scope > p').forEach((paragraph) => {
          if (paragraph.querySelector('img') && !paragraph.textContent.trim()) {
            paragraph.classList.add('hero-trust-image');
          }
        });
      });
      proof.append(trust);
    }
    block.append(proof);
  } else if (trust.hasChildNodes()) block.append(trust);
  // Every hero variant (Home proof, About badges) gets the live Clutch badge on its Clutch card,
  // whether the card is identified by a bold Clutch title or only by the Clutch logo.
  trust.querySelectorAll(':scope > li').forEach((item) => {
    const clutch = cellText(item.querySelector('strong')).toLowerCase() === 'clutch'
      || [...item.querySelectorAll('img')].some((img) => /clutch/i.test(img.getAttribute('src') || ''));
    if (clutch) decorateClutchWidget(item);
  });
  // Do not make EDS wait for the decorative background before loading fonts/header.
  if (backgroundImage) block.append(background);
  // the live contour field draws here once scripts/delayed.js has loaded
  if (block.classList.contains('home')) {
    const field = document.createElement('canvas');
    field.className = 'hero-field';
    field.setAttribute('aria-hidden', 'true');
    block.append(field);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = () => (window.requestIdleCallback || window.setTimeout)(() => {
        import('../../scripts/field.js').then(({ default: draw }) => draw(field));
      }, { timeout: 1500 });
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
    }
  }
  block.querySelectorAll('a[target="_blank"]').forEach((link) => {
    link.relList.add('noopener', 'noreferrer');
  });
}
