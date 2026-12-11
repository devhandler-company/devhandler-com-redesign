import { buildBlock, toClassName } from './aem.js';
import { prepareBlogCTA } from './blog-page.js';
import { loadIndex, normalizeArticles, parseTags } from './blog-index.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function metadata(doc, ...names) {
  return names.map((name) => doc.querySelector(`meta[name="${name}"], meta[property="${name}"]`)
    ?.content.trim()).find(Boolean) || '';
}

function safeURL(value) {
  try {
    const url = new URL(value, window.location.href);
    return value && ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function publicationDate(value) {
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
    'august', 'september', 'october', 'november', 'december'];
  const written = value.match(/^([a-z]+) (\d{1,2}), (\d{4})$/i);
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  const parts = iso ? [Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])]
    : written && [Number(written[3]), months.indexOf(written[1].toLowerCase()), Number(written[2])];
  if (!parts || parts[1] < 0) return null;
  const date = new Date(Date.UTC(...parts));
  return date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1]
    && date.getUTCDate() === parts[2] ? date : null;
}

async function loadArticleMetadata(doc, info) {
  const source = safeURL(metadata(doc, 'blog-index') || '/blog/query-index.json');
  if (!source) return;
  const canonical = safeURL(doc.querySelector('link[rel="canonical"]')?.getAttribute('href'));
  const path = new URL(canonical || window.location.href).pathname.replace(/\/$/, '').replace(/\.html$/, '');
  try {
    const records = await loadIndex(source);
    const article = normalizeArticles(records, source).find((record) => record.path === path);
    if (article?.category) {
      let category = info.querySelector('.hero-article-category');
      if (!category) {
        category = element('span', '', 'hero-article-category');
        info.prepend(category);
      }
      category.textContent = article.category;
    }
    if (article?.readingTime) info.querySelector('.hero-article-reading-time').textContent = article.readingTime;
  } catch { /* Keep authored metadata and estimated reading time if the index is unavailable. */ }
}

/** Adds the authored date to the BlogPosting JSON-LD when the metadata omits it. */
function addPostingDates(doc, isoDate) {
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
    try {
      const data = JSON.parse(script.textContent);
      const nodes = Array.isArray(data) ? data : data['@graph'] || [data];
      const posting = nodes.find((node) => [].concat(node?.['@type']).includes('BlogPosting'));
      if (!posting || posting.datePublished) return;
      posting.datePublished = isoDate;
      posting.dateModified = posting.dateModified || isoDate;
      script.textContent = JSON.stringify(data);
    } catch { /* Malformed authored JSON-LD stays untouched. */ }
  });
}

function articleMetadata(doc, main, byline) {
  const info = element('div', '', 'hero-article-meta');
  const legacy = byline?.textContent.trim().match(/^By\s+(.+?)(?:\s*\|\s*Published\s+(.+))?$/i);
  const category = parseTags(metadata(doc, 'category'))[0]
    || [...doc.querySelectorAll('meta[property="article:tag"], meta[name="tags"]')]
      .flatMap((tag) => parseTags(tag.content))[0];
  if (category) info.append(element('span', category, 'hero-article-category'));
  const author = metadata(doc, 'author', 'article:author') || legacy?.[1];
  if (author) {
    const attribution = element('span', '', 'hero-article-author');
    const portrait = safeURL(metadata(doc, 'author-image'));
    if (portrait) {
      const image = element('img');
      image.src = portrait;
      image.alt = '';
      image.width = 40;
      image.height = 40;
      attribution.append(image);
    }
    attribution.append(element('strong', author));
    info.append(attribution);
  }
  const dateText = metadata(doc, 'publication-date', 'published-date', 'article:published_time')
    || legacy?.[2] || '';
  const date = publicationDate(dateText);
  if (date) {
    // en-GB abbreviates September as "Sept"; keep three letters like the blog cards.
    const time = element('time', new Intl.DateTimeFormat('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    }).formatToParts(date)
      .map((part) => (part.type === 'month' ? part.value.slice(0, 3) : part.value)).join(''));
    time.dateTime = date.toISOString().slice(0, 10);
    info.append(time);
    addPostingDates(doc, time.dateTime);
  } else if (dateText) info.append(element('span', dateText));
  const copy = main.cloneNode(true);
  copy.querySelectorAll('.hero, .blog-hero, .blog-lets-talk, .cta, .blog-table-of-contents')
    .forEach((node) => node.remove());
  const minutes = Math.max(1, Math.ceil(copy.textContent.trim().split(/\s+/).filter(Boolean).length / 200));
  info.append(element('span', `${minutes} min read`, 'hero-article-reading-time'));
  loadArticleMetadata(doc, info);
  return info;
}

function breadcrumbs(title) {
  const home = element('a', 'Home');
  home.href = '/';
  const blog = element('a', 'Blog');
  blog.href = '/blog';
  return [element('p'), element('p'), element('p', title)].map((paragraph, index) => {
    if (index < 2) paragraph.append(index === 0 ? home : blog);
    return paragraph;
  });
}

/** Identify article pages independently of the legacy template shared with the listing. */
export function isBlogArticle(doc) {
  const main = doc.querySelector('main');
  return Boolean(main && (metadata(doc, 'template') === 'blog-article'
    || main.querySelector('.hero.blog.article')
    || (/^\/blog\/.+/.test(window.location.pathname)
      && main.querySelector('.blog-hero, h1'))));
}

let authorsRequest;

/** Authors sheet (name, title, image) is the source of truth for role and portrait. */
function loadAuthors() {
  if (!authorsRequest) {
    authorsRequest = fetch(`${window.hlx.codeBasePath}/authors.json`)
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((json) => json.data || [])
      .catch(() => []);
  }
  return authorsRequest;
}

async function findAuthor(name) {
  const key = toClassName(name);
  return (await loadAuthors()).find((row) => toClassName(row.name || '') === key);
}

function authorPortrait(avatar, src) {
  const portrait = safeURL(src);
  if (!portrait) return;
  avatar.querySelector('img')?.remove();
  const image = element('img', '', 'blog-article-author-image');
  image.src = portrait;
  image.alt = '';
  image.loading = 'lazy';
  image.width = 48;
  image.height = 48;
  avatar.append(image);
}

/** Author card sits before Related articles. Name: page metadata; role and photo: authors sheet. */
function addAuthorCard(doc, main, legacyAuthor) {
  if (main.querySelector('.blog-article-author')) return;
  const name = metadata(doc, 'author', 'article:author') || legacyAuthor;
  if (!name) return;
  const card = element('aside', '', 'blog-article-author');
  card.setAttribute('aria-label', 'About the author');
  const avatar = element('div', '', 'blog-article-author-avatar');
  authorPortrait(avatar, metadata(doc, 'author-image'));
  const who = element('div', '', 'blog-article-author-who');
  who.append(element('p', name, 'blog-article-author-name'));
  const setRole = (text) => {
    if (!text) return;
    let role = who.querySelector('.blog-article-author-role');
    if (!role) {
      role = element('p', '', 'blog-article-author-role');
      who.append(role);
    }
    role.textContent = text;
  };
  setRole(metadata(doc, 'author-title', 'author-role', 'author-position', 'author-job-title'));
  card.append(avatar, who);
  findAuthor(name).then((author) => {
    if (!author) return;
    setRole(author.title);
    authorPortrait(avatar, author.image);
    const heroPortrait = main.querySelector('.hero-article-author');
    if (heroPortrait && !heroPortrait.querySelector('img') && safeURL(author.image)) {
      const image = element('img');
      image.src = safeURL(author.image);
      image.alt = '';
      image.width = 40;
      image.height = 40;
      heroPortrait.prepend(image);
    }
  });
  const section = element('div', '', 'blog-article-author-section');
  section.append(card);
  const related = main.querySelector('.blog-article-related');
  if (related) related.before(section);
  else {
    const cta = [...main.children].find((child) => child.querySelector('.cta'));
    if (cta) cta.before(section);
    else main.append(section);
  }
}

/** Related articles sit between the article body and the closing CTA, or last without a CTA. */
function addRelatedArticles(main) {
  if (main.querySelector('.cards.related')) return;
  const heading = element('h2', 'Related articles');
  const all = element('a', 'All posts');
  all.href = '/blog';
  const intro = buildBlock('section-intro', [[''], [{ elems: [heading] }], [''], [{ elems: [all] }]]);
  const cards = buildBlock('cards', []);
  cards.classList.add('insight', 'related');
  const section = element('div', '', 'blog-article-related');
  section.append(intro, cards);
  const cta = [...main.children].find((child) => child.querySelector('.cta'));
  if (cta) cta.before(section);
  else main.append(section);
}

/** Normalize old documents before EDS decoration; keep native body content and blocks. */
/** Older articles use Accordion (one cell: H3 question + answer) and Blog Tip blocks. */
function migrateLegacyBlocks(main) {
  main.querySelectorAll(':scope > div > .accordion').forEach((legacy) => {
    const rows = [...legacy.children].map((row) => {
      const cell = row.firstElementChild;
      const question = cell?.querySelector('h2, h3, h4');
      if (!cell || !question) return null;
      const title = question.textContent.replace(/^\s*Q:\s*/i, '').trim();
      question.remove();
      const first = cell.querySelector('p > strong:first-child');
      if (first && /^A:$/i.test(first.textContent.trim())) first.remove();
      const answer = element('div');
      answer.append(...cell.childNodes);
      return [title, { elems: [...answer.childNodes] }];
    }).filter(Boolean);
    if (rows.length) legacy.replaceWith(buildBlock('faq', rows));
  });
  main.querySelectorAll(':scope > div > .blog-tip').forEach((legacy) => {
    const cell = legacy.querySelector(':scope > div > div');
    if (!cell) return;
    // A short bold lead ending with a colon ("Mini case vignette:") becomes the label.
    const lead = cell.querySelector(':scope > strong:first-child, :scope > p:first-child > strong:first-child');
    const leadText = lead?.textContent.trim() || '';
    const label = /^.{1,40}:$/.test(leadText) ? leadText.slice(0, -1).trim() : '';
    if (label) lead.remove();
    const rows = [];
    if (label) rows.push(['Label', label]);
    rows.push(['Content', { elems: [...cell.childNodes] }]);
    legacy.replaceWith(buildBlock('callout', rows));
  });
}

export function prepareBlogArticle(doc) {
  const main = doc.querySelector('main');
  if (!main || doc.body.classList.contains('blog-article-page')) return;
  doc.body.classList.add('blog-article-page');
  const legacyHero = main.querySelector('.blog-hero');
  const modernHero = main.querySelector('.hero.blog');
  modernHero?.classList.add('article');
  let heading = main.querySelector('h1');
  const title = heading?.textContent.trim() || legacyHero?.children[1]?.textContent.trim()
    || metadata(doc, 'og:title') || doc.title;
  if (!heading) heading = element('h1', title);
  const next = heading.nextElementSibling;
  const byline = next?.matches('p') && /^By\s+.{1,160}(?:\|\s*Published\s+.+)?$/i.test(next.textContent.trim())
    ? next : null;
  const info = articleMetadata(doc, main, byline);
  byline?.remove();
  if (modernHero) {
    if (!modernHero.querySelector('h1')) {
      const contentCell = [...modernHero.children].find((row) => row.firstElementChild
        ?.textContent.trim().toLowerCase() === 'content')?.children[1];
      if (contentCell) contentCell.prepend(heading);
      else modernHero.append(...buildBlock('hero', [['Content', { elems: [heading] }]]).children);
    }
    const fields = new Set([...modernHero.children].map((row) => row.firstElementChild
      ?.textContent.trim().toLowerCase()));
    const rows = [];
    if (!fields.has('breadcrumbs')) rows.push(['Breadcrumbs', { elems: breadcrumbs(title) }]);
    if (!fields.has('metadata')) rows.push(['Metadata', { elems: [info] }]);
    const extra = buildBlock('hero', rows);
    modernHero.append(...extra.children);
  } else {
    const content = [heading];
    const description = metadata(doc, 'description', 'og:description');
    if (description) content.push(element('p', description));
    const rows = [
      ['Breadcrumbs', { elems: breadcrumbs(title) }],
      ['Content', { elems: content }],
      ['Metadata', { elems: [info] }],
    ];
    const cover = legacyHero?.querySelector('picture');
    if (cover) rows.push(['Image', { elems: [cover] }]);
    const hero = buildBlock('hero', rows);
    hero.classList.add('blog', 'article');
    const section = element('div');
    section.append(hero);
    if (legacyHero) legacyHero.replaceWith(hero);
    else main.prepend(section);
    const heroSection = hero.closest('main > div');
    // An old document can put its hero and body in the same section.
    if (heroSection.children.length > 1) {
      hero.before(section);
      section.append(hero);
      main.prepend(section);
    } else main.prepend(heroSection);
  }
  main.querySelectorAll('.blog-table-of-contents').forEach((toc) => toc.remove());
  migrateLegacyBlocks(main);
  prepareBlogCTA(main);
  [...main.children].forEach((section) => {
    if (!section.textContent.trim() && !section.querySelector('img, iframe')) section.remove();
    else if (!section.querySelector('.hero.blog.article, .cta')) section.classList.add('blog-article-section');
  });
  addRelatedArticles(main);
  addAuthorCard(doc, main, byline && info.querySelector('.hero-article-author strong')?.textContent);
}

function decorateFigures(article) {
  article.querySelectorAll('.default-content-wrapper > p').forEach((paragraph) => {
    const picture = paragraph.querySelector('picture');
    if (!picture || paragraph.textContent.trim() || paragraph.children.length !== 1) return;
    const caption = paragraph.nextElementSibling;
    const figure = element('figure');
    figure.append(picture);
    if (caption?.matches('p') && /^Figure\s*[:\d]/i.test(caption.textContent.trim())) {
      const text = element('figcaption');
      text.append(...caption.childNodes);
      figure.append(text);
      caption.remove();
    }
    const image = figure.querySelector('img');
    if (image && !image.alt.trim()) {
      // Docs images rarely carry alt text: use the caption, else the section heading above.
      const captionText = figure.querySelector('figcaption')?.textContent
        .replace(/^Figure\s*\d*\s*[:.]?\s*/i, '').trim();
      let heading = paragraph.previousElementSibling;
      while (heading && !heading.matches('h2, h3, h4')) heading = heading.previousElementSibling;
      const alt = captionText || heading?.textContent.trim()
        || document.querySelector('main h1')?.textContent.trim();
      if (alt) image.alt = alt;
    }
    paragraph.replaceWith(figure);
  });
}

/** Video share links (Loom, YouTube) authored alone in a paragraph become inline players. */
function videoEmbedURL(href) {
  let url;
  try { url = new URL(href); } catch { return ''; }
  const host = url.hostname.replace(/^www\./, '');
  const loom = host === 'loom.com' && url.pathname.match(/^\/(?:share|embed)\/([a-f0-9]{16,})/i);
  if (loom) return `https://www.loom.com/embed/${loom[1]}`;
  const youtube = (host === 'youtu.be' && url.pathname.slice(1))
    || (['youtube.com', 'm.youtube.com'].includes(host) && url.searchParams.get('v'));
  if (youtube && /^[\w-]{6,20}$/.test(youtube)) return `https://www.youtube-nocookie.com/embed/${youtube}`;
  return '';
}

function decorateVideoEmbeds(article) {
  article.querySelectorAll('.default-content-wrapper > p').forEach((paragraph) => {
    const links = paragraph.querySelectorAll('a');
    if (links.length !== 1 || paragraph.textContent.trim() !== links[0].textContent.trim()) return;
    const src = videoEmbedURL(links[0].href);
    if (!src) return;
    const figure = element('figure', '', 'blog-article-video');
    const frame = element('iframe');
    frame.src = src;
    frame.title = `Video: ${document.querySelector('main h1')?.textContent.trim() || 'article demo'}`;
    frame.loading = 'lazy';
    frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    figure.append(frame);
    paragraph.replaceWith(figure);
  });
}

/** Older documents author bullets as dash-prefixed paragraphs instead of native lists. */
function decorateLegacyLists(article) {
  article.querySelectorAll('.default-content-wrapper').forEach((wrapper) => {
    let list;
    [...wrapper.children].forEach((paragraph) => {
      const text = paragraph.firstChild;
      if (!paragraph.matches('p') || text?.nodeType !== Node.TEXT_NODE
        || !/^\s*[–—-]\s+/.test(text.textContent)) { list = undefined; return; }
      if (!list) {
        list = element('ul');
        paragraph.before(list);
      }
      text.textContent = text.textContent.replace(/^\s*[–—-]\s+/, '');
      const item = element('li');
      item.append(...paragraph.childNodes);
      list.append(item);
      paragraph.remove();
    });
  });
}

function sharePanel(doc) {
  const share = element('div', '', 'blog-article-share');
  share.append(element('p', 'Share'));
  const actions = element('div', '', 'blog-article-share-actions');
  const canonical = safeURL(doc.querySelector('link[rel="canonical"]')?.getAttribute('href'))
    || window.location.href.split('#')[0];
  const url = encodeURIComponent(canonical);
  const destinations = [
    ['LinkedIn', 'linkedin', `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ['X', 'x', `https://twitter.com/intent/tweet?url=${url}`],
    ['Facebook', 'facebook', `https://www.facebook.com/sharer/sharer.php?u=${url}`],
  ];
  destinations.forEach(([name, icon, href]) => {
    const link = element('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Share on ${name}`);
    const image = element('img');
    image.src = `${window.hlx.codeBasePath}/icons/footer-${icon}.svg`;
    image.alt = '';
    link.append(image);
    actions.append(link);
  });
  const copy = element('button');
  const icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('width', '24');
  icon.setAttribute('height', '24');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-width', '1.5');
  icon.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2');
  icon.append(path);
  copy.append(icon);
  copy.type = 'button';
  copy.setAttribute('aria-label', 'Copy article link');
  const status = element('span', '', 'blog-article-share-status');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(canonical);
      status.textContent = 'Link copied';
    } catch {
      const link = element('a', 'Copy this article URL');
      link.href = canonical;
      status.replaceChildren(link);
    }
  });
  actions.append(copy);
  share.append(actions, status);
  return share;
}

/** Assemble decorated sections without changing the EDS block loading contract. */
export function decorateBlogArticle(doc) {
  const main = doc.querySelector('main');
  if (!doc.body.classList.contains('blog-article-page') || main.querySelector('.blog-article-layout')) return;
  const sections = [...main.querySelectorAll(':scope > .blog-article-section')];
  if (!sections.length) return;
  const layout = element('div', '', 'blog-article-layout');
  const article = element('article', '', 'blog-article-content');
  article.setAttribute('aria-label', 'Article content');
  sections[0].before(layout);
  article.append(...sections);
  decorateFigures(article);
  decorateVideoEmbeds(article);
  decorateLegacyLists(article);
  article.querySelectorAll('.table-wrapper').forEach((wrapper) => {
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', wrapper.closest('.section')?.querySelector('h2')?.textContent.trim()
      || 'Article table');
  });
  const aside = element('aside', '', 'blog-article-sidebar');
  aside.setAttribute('aria-label', 'Article navigation and sharing');
  const sticky = element('div', '', 'blog-article-sidebar-inner');
  const headings = [...article.querySelectorAll('.default-content-wrapper h2')];
  if (headings.length) {
    const contents = element('details', '', 'blog-article-toc');
    const summary = element('summary', 'Contents', 'blog-article-toc-label');
    const desktop = window.matchMedia('(min-width: 900px)');
    const syncContents = () => {
      contents.open = desktop.matches;
      summary.tabIndex = desktop.matches ? -1 : 0;
    };
    summary.addEventListener('click', (event) => {
      if (desktop.matches) event.preventDefault();
    });
    desktop.addEventListener('change', syncContents);
    syncContents();
    const nav = element('nav');
    nav.setAttribute('aria-label', 'Contents');
    const list = element('ol');
    const used = new Set([...doc.querySelectorAll('[id]')].map((node) => node.id));
    const links = headings.map((heading) => {
      if (!heading.id || doc.getElementById(heading.id) !== heading) {
        const base = toClassName(heading.textContent.trim()) || 'section';
        let id = base;
        let index = 2;
        while (used.has(id)) { id = `${base}-${index}`; index += 1; }
        heading.id = id;
        used.add(id);
      }
      const link = element('a', heading.textContent.trim());
      link.href = `#${encodeURIComponent(heading.id)}`;
      link.addEventListener('click', () => {
        if (desktop.matches) return;
        contents.open = false;
        heading.tabIndex = -1;
        window.requestAnimationFrame(() => heading.focus({ preventScroll: true }));
      });
      const item = element('li');
      item.append(link);
      list.append(item);
      return link;
    });
    const update = () => {
      const offset = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--nav-height')) || 76;
      let active = 0;
      headings.forEach((heading, index) => {
        if (heading.getBoundingClientRect().top <= offset + 48) active = index;
      });
      if (window.scrollY > 0
        && window.scrollY + window.innerHeight >= doc.documentElement.scrollHeight - 4) {
        active = headings.length - 1;
      }
      links.forEach((link, index) => {
        if (index === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    let scheduled = false;
    window.addEventListener('scroll', () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => { update(); scheduled = false; });
    }, { passive: true });
    window.addEventListener('resize', update);
    const observer = new MutationObserver(update);
    observer.observe(article, { subtree: true, attributes: true, attributeFilter: ['style', 'data-section-status'] });
    update();
    nav.append(list);
    contents.append(summary, nav);
    sticky.append(contents);
  }
  sticky.append(sharePanel(doc));
  const cta = element('div', '', 'blog-article-contact');
  cta.append(element('h2', 'Talk to an expert'), element('p', 'Discuss your AEM goals with our team.'));
  const contact = element('a', 'Book a free AEM audit', 'button');
  contact.href = 'https://calendly.com/yevhen-kliakhin';
  contact.target = '_blank';
  contact.rel = 'noopener noreferrer';
  cta.append(contact);
  sticky.append(cta);
  aside.append(sticky);
  const mobileAudit = element('div', '', 'blog-article-mobile-audit');
  const auditLink = element('a', 'Book a free AEM audit', 'button');
  auditLink.href = contact.href;
  auditLink.target = contact.target;
  auditLink.rel = contact.rel;
  mobileAudit.append(auditLink);
  layout.append(article, aside, mobileAudit);
}
