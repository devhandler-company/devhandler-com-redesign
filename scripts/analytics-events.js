/*
 * GA4 interaction events. Started from consented.js together with the Google tag. Without
 * analytics consent (advanced consent mode) they go out as cookieless pings; in basic mode
 * ga-disable-<ID> stops the hits after a withdrawal.
 * generate_lead is sent by blocks/form/form.js after a successful submit.
 */

let started = false;

const SCHEDULE_HOSTS = /(^|\.)calendly\.com$/;

function send(name, params) {
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}

/** Where on the page the click happened: block name, else section id, else "page". */
function locationOf(el) {
  const block = el.closest('[data-block-name]');
  if (block) return block.dataset.blockName;
  if (el.closest('header')) return 'header';
  if (el.closest('footer')) return 'footer';
  return el.closest('.section')?.id || 'page';
}

function linkParams(link) {
  return {
    link_text: link.textContent.trim().replace(/\s+/g, ' ').slice(0, 100),
    link_url: link.href,
    cta_location: locationOf(link),
  };
}

function onClick(event) {
  const link = event.target.closest?.('a[href]');
  if (!link) return;
  const href = link.getAttribute('href') || '';

  if (href.startsWith('mailto:') || href.startsWith('tel:')) {
    send('contact_click', {
      method: href.startsWith('mailto:') ? 'email' : 'phone',
      cta_location: locationOf(link),
    });
    return;
  }

  let url;
  try {
    url = new URL(link.href, window.location.href);
  } catch {
    return;
  }

  if (SCHEDULE_HOSTS.test(url.hostname)) {
    send('schedule_click', linkParams(link));
    return;
  }

  if (url.hash === '#contact-us-form' || link.classList.contains('button')) {
    send('cta_click', linkParams(link));
  }
}

const startedForms = new WeakSet();

function onFocus(event) {
  const form = event.target.closest?.('form');
  if (!form || startedForms.has(form)) return;
  startedForms.add(form);
  // Not "form_start": GA4 enhanced measurement may already send that name.
  send('contact_form_start', {
    form_id: form.closest('.section')?.id || 'contact-form',
    page_path: window.location.pathname,
  });
}

export default function startAnalyticsEvents() {
  if (started) return;
  started = true;
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('focusin', onFocus);
}
