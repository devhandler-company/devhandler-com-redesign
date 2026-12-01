/** One accessible roster, with decorative desktop marquee copies. */
export default function decorate(block) {
  if (block.querySelector(':scope > .client-logos-list')) return;
  const list = document.createElement('ul');
  list.className = 'client-logos-list';
  list.setAttribute('role', 'list');
  let heading;

  [...block.children].forEach((row) => {
    const [nameCell, imageCell, surfaceCell] = row.children;
    const name = nameCell?.textContent.trim();
    if (!name) return;
    if (name.toLowerCase() === 'heading') {
      const text = imageCell?.textContent.trim();
      if (text) {
        heading = document.createElement('h2');
        heading.className = 'client-logos-heading';
        heading.textContent = text;
      }
      return;
    }

    const item = document.createElement('li');
    item.className = 'client-logos-item';
    if (surfaceCell?.textContent.trim().toLowerCase() === 'light') {
      item.classList.add('client-logos-light');
    }
    if (surfaceCell?.textContent.trim().toLowerCase() === 'monochrome') {
      item.classList.add('client-logos-monochrome');
    }
    const authoredImage = imageCell?.querySelector('img');
    const raw = authoredImage?.getAttribute('src')
      || imageCell?.querySelector('a[href]')?.getAttribute('href')
      || imageCell?.textContent.trim();
    let url;
    if (raw) {
      try {
        const candidate = new URL(raw, document.baseURI);
        if (['http:', 'https:'].includes(candidate.protocol)) url = candidate.href;
      } catch { /* An invalid asset falls back to the client name. */ }
    }

    const label = document.createElement('span');
    label.className = 'client-logos-name';
    label.textContent = name;
    item.append(label);
    if (url) {
      const img = authoredImage || document.createElement('img');
      const picture = authoredImage?.closest('picture');
      // The logo carries the client name; the visually hidden label is skipped to avoid a repeat.
      img.alt = name;
      label.setAttribute('aria-hidden', 'true');
      img.loading = 'lazy';
      img.decoding = 'async';
      // The cell reserves a fixed image slot; names remain readable if loading fails.
      if (!img.hasAttribute('width')) img.width = 192;
      if (!img.hasAttribute('height')) img.height = 64;
      const bundled = new URL('/blocks/client-logos/', document.baseURI).href;
      if (!picture && url.startsWith(bundled)
        && /\/(rx|maytag|helios|smartcat|dhl|languagewire|sonova|bmw|prinova|six-flags)\.webp$/.test(url)) {
        img.srcset = `${url} 1x, ${url.replace('.webp', '-2x.webp')} 2x, ${url.replace('.webp', '-3x.webp')} 3x`;
      }
      img.addEventListener('error', () => {
        item.classList.remove('client-logos-has-image');
        label.removeAttribute('aria-hidden');
        (picture || img).remove();
      }, { once: true });
      if (!authoredImage) img.src = url;
      item.classList.add('client-logos-has-image');
      item.append(picture || img);
      if (img.complete && !img.naturalWidth && img.getAttribute('src')) {
        item.classList.remove('client-logos-has-image');
        label.removeAttribute('aria-hidden');
        (picture || img).remove();
      }
    }
    list.append(item);
  });

  block.replaceChildren();
  if (heading) block.append(heading);
  block.append(list);
  if (block.classList.contains('strip')) {
    list.setAttribute('aria-label', heading?.textContent || 'Client logos');
    const mobile = window.matchMedia('(width < 900px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopRows = list.children.length >= 12 && !block.classList.contains('compact');
    const updateFocus = () => {
      list.tabIndex = list.children.length
        && (mobile.matches || reducedMotion.matches || !desktopRows) ? 0 : -1;
      if (!mobile.matches && !reducedMotion.matches && desktopRows) list.blur();
    };
    updateFocus();
    mobile.addEventListener('change', updateFocus);
    reducedMotion.addEventListener('change', updateFocus);
  }

  // Short lists remain static; decorative groups repeat to cover wide viewports.
  if (list.children.length >= 12 && !block.classList.contains('compact')) {
    const rows = document.createElement('div');
    rows.className = 'client-logos-rows';
    rows.setAttribute('aria-hidden', 'true');
    let items = [...list.children];
    const midpoint = Math.ceil(items.length / 2);
    if (block.classList.contains('rotated')) {
      items = [...items.slice(midpoint), ...items.slice(0, midpoint)];
    }
    const renderRows = [items.slice(0, midpoint), items.slice(midpoint)].map((clients) => {
      const row = document.createElement('div');
      row.className = 'client-logos-row';
      const track = document.createElement('div');
      track.className = 'client-logos-track';
      let previousCopies = 0;
      const fill = (width) => {
        // 224 px logo slots + 40 px spacing, moving at 40 CSS px per second.
        const copies = Math.max(1, Math.ceil(width / (clients.length * 264)));
        if (copies === previousCopies) return;
        previousCopies = copies;
        track.replaceChildren();
        track.style.setProperty('--client-logos-duration', `${(clients.length * copies * 264) / 40}s`);
        for (let repeat = 0; repeat < 2; repeat += 1) {
          const group = document.createElement('div');
          group.className = 'client-logos-group';
          Array.from({ length: copies }, () => clients).flat().forEach((client) => {
            const copy = document.createElement('div');
            copy.className = client.className;
            [...client.childNodes].forEach((node) => copy.append(node.cloneNode(true)));
            copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
            copy.querySelector('img')?.addEventListener('error', () => {
              copy.classList.remove('client-logos-has-image');
              copy.querySelector('picture, img')?.remove();
            }, { once: true });
            group.append(copy);
          });
          track.append(group);
        }
      };
      row.append(track);
      rows.append(row);
      return fill;
    });
    block.classList.add('client-logos-animated');
    block.append(rows);
    const pause = document.createElement('button');
    pause.type = 'button';
    pause.className = 'client-logos-pause';
    pause.textContent = 'Pause logos';
    pause.addEventListener('click', () => {
      const paused = block.classList.toggle('client-logos-paused');
      pause.textContent = paused ? 'Resume logos' : 'Pause logos';
    });
    block.append(pause);
    const resize = () => renderRows.forEach((fill) => fill(block.clientWidth));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(block);
  }
}
