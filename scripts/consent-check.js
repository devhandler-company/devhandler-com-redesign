/*
 * First-party cookie consent (GDPR / ePrivacy). No third-party CMP.
 *
 * - Categories: analytics (GA4, Clarity) and marketing (Google Ads signals, OpenAI pixel).
 * - Google Consent Mode v2 defaults are all denied; consented.js maps the choice onto each tool.
 * - COOKIELESS_BEFORE_CONSENT decides what runs before the visitor opts in (see consented.js).
 * - The choice is stored in localStorage for 12 months, then asked again.
 * - Bump VERSION when categories or the tools behind them change to ask everybody again.
 * - Any link ending in #cookie-settings (the footer's "Cookie settings") reopens the preferences.
 * - Fires `consent.update` on window with { consented, decided, categories }.
 */
const STORAGE_KEY = 'dh-consent';
const VERSION = 2;
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const SETTINGS_HASH = '#cookie-settings';
const LEFTOVER_COOKIES = /(^|;\s*)(_ga|_gid|_gcl_|_clck|_clsk|__oppref|__obref)/;

/**
 * false: basic consent mode. Nothing non-essential loads until the visitor opts in.
 * true: advanced consent mode. GA4 and Clarity load on every visit and run without cookies
 * until the visitor opts in. Needs the privacy policy to describe it before it ships.
 */
const COOKIELESS_BEFORE_CONSENT = false;

let memory = null; // fallback when localStorage is blocked
let current = { analytics: false, marketing: false };
let decided = false;
let toolsLoaded = false;

function read() {
  let raw = memory;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY) ?? memory;
  } catch { /* storage blocked: use the in-memory copy */ }
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data.version !== VERSION || Date.now() - data.timestamp > MAX_AGE_MS) return null;
    return { analytics: data.analytics === true, marketing: data.marketing === true };
  } catch {
    return null;
  }
}

function write(categories) {
  memory = JSON.stringify({ version: VERSION, timestamp: Date.now(), ...categories });
  try {
    window.localStorage.setItem(STORAGE_KEY, memory);
  } catch { /* kept in memory for this page view only */ }
}

/** Google Consent Mode v2: everything denied until the visitor decides. */
function setConsentDefaults() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // gtag.js needs the arguments object itself, not an array
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  }
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  });
  // Without ad_storage consent, strip ad click IDs from what Google receives.
  window.gtag('set', 'ads_data_redaction', true);
}

async function apply(categories) {
  current = { analytics: categories.analytics === true, marketing: categories.marketing === true };
  const granted = current.analytics || current.marketing;
  // Basic mode with nothing granted: load nothing, unless there is something to clean up
  // (a withdrawal, or cookies left over from before this banner existed).
  if (!COOKIELESS_BEFORE_CONSENT && !granted && !toolsLoaded
    && !LEFTOVER_COOKIES.test(document.cookie)) return;
  toolsLoaded = true;
  const { default: applyConsent } = await import('./consented.js');
  applyConsent(current, COOKIELESS_BEFORE_CONSENT);
}

function notify() {
  window.dispatchEvent(new CustomEvent('consent.update', {
    detail: { consented: current.analytics, decided, categories: { ...current } },
  }));
}

async function save(categories) {
  decided = true;
  write({ analytics: categories.analytics === true, marketing: categories.marketing === true });
  await apply(categories);
  notify();
}

async function openSettings() {
  const { openSettings: open } = await import('./consent-ui.js');
  open(current, save);
}

function init() {
  setConsentDefaults();
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href]');
    if (link?.hash !== SETTINGS_HASH) return;
    e.preventDefault();
    openSettings();
  });

  const stored = read();
  if (stored) {
    decided = true;
    apply(stored).then(notify);
    return;
  }
  apply({ analytics: false, marketing: false }).then(notify);
  import('./consent-ui.js').then(({ showBanner }) => showBanner(save, openSettings));
}

init();
