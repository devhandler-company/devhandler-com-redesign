/*
 * Everything that depends on the visitor's cookie choice. Imported by consent-check.js once there
 * is something to run or clean up. Add new tools here, never in head.html.
 *
 * - analytics: Google Analytics 4 (analytics_storage) and Microsoft Clarity.
 * - marketing: Google ad measurement (ad_storage, ad_user_data) and the OpenAI pixel.
 *   ad_personalization (remarketing) stays denied; the banner does not ask for it.
 * With `cookieless` (advanced consent mode) the Google tag and Clarity also run without consent:
 * no cookies, only Google's cookieless pings and Clarity's per-page-view sessions.
 * The OpenAI pixel has no such mode and always waits for marketing consent.
 */
import { loadScript } from './aem.js';
import startAnalyticsEvents from './analytics-events.js';

const GA_ID = 'G-MK7D7VGSZM';
const CLARITY_ID = 'u8imgeq07o';
const OAI_PIXEL_ID = 'DTh6kSLSsfHCAwtXEEsuh7';
const COOKIES = {
  analytics: [/^_ga/, /^_gid$/, /^_gat/, /^_clck$/, /^_clsk$/, /^CLID$/, /^ANONCHK$/, /^SM$/, /^MR$/],
  marketing: [/^_gcl_/, /^__oppref$/, /^__obref$/],
};

let gaStarted = false;
let clarityStarted = false;
let oaiStarted = false;

const state = (on) => (on ? 'granted' : 'denied');

function updateGoogleTag({ analytics, marketing }, run) {
  window[`ga-disable-${GA_ID}`] = !run;
  window.gtag('consent', 'update', {
    analytics_storage: state(analytics),
    ad_storage: state(marketing),
    ad_user_data: state(marketing),
    // No remarketing: the banner does not ask for ad personalisation.
    ad_personalization: 'denied',
  });
  if (!run || gaStarted) return;
  gaStarted = true;
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  startAnalyticsEvents();
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`).catch(() => {
    gaStarted = false;
  });
}

/** Clarity's queue stub. Calls made before the tag loads replay from window.clarity.q. */
function ensureClarityQueue() {
  window.clarity = window.clarity || function clarity() {
    // Clarity's queue needs the arguments object
    // eslint-disable-next-line prefer-rest-params
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
}

function updateClarity({ analytics, marketing }, run) {
  if (!run && !window.clarity) return;
  ensureClarityQueue();
  window.clarity('consentv2', { ad_Storage: state(marketing), analytics_Storage: state(analytics) });
  if (!run || clarityStarted) return;
  clarityStarted = true;
  loadScript(`https://www.clarity.ms/tag/${CLARITY_ID}`).catch(() => {
    clarityStarted = false;
  });
}

/** ChatGPT Ads pixel queue stub. Calls made before the SDK loads replay from window.oaiq.q. */
function ensureOaiQueue() {
  if (window.oaiq) return;
  const q = function oaiq() {
    // the SDK's queue needs the arguments object
    // eslint-disable-next-line prefer-rest-params
    q.q.push(arguments);
  };
  q.q = [];
  window.oaiq = q;
}

/** ChatGPT Ads (OpenAI) measurement pixel. Conversions are sent from blocks via window.oaiq. */
function updateOpenAIPixel({ marketing }) {
  if (!marketing) {
    // Also removes the pixel's __oppref and __obref cookies.
    if (window.oaiq) window.oaiq('consent', false);
    return;
  }
  ensureOaiQueue();
  window.oaiq('consent', true);
  if (oaiStarted) return;
  oaiStarted = true;
  const debug = !/(^|\.)devhandler\.com$/.test(window.location.hostname);
  window.oaiq('init', { pixelId: OAI_PIXEL_ID, debug });
  window.oaiq('measure', 'page_viewed', { type: 'contents' });
  loadScript('https://bzrcdn.openai.com/sdk/oaiq.min.js').catch(() => {
    oaiStarted = false;
  });
}

function clearCookies(patterns) {
  const parts = window.location.hostname.split('.');
  const domains = ['', window.location.hostname];
  for (let i = 1; i < parts.length - 1; i += 1) domains.push(`.${parts.slice(i).join('.')}`);
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0].trim();
    if (!patterns.some((pattern) => pattern.test(name))) return;
    domains.forEach((domain) => {
      const scope = domain ? `; domain=${domain}` : '';
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${scope}`;
    });
  });
}

/**
 * Applies the visitor's choice to every tool: starts what is allowed, tells the rest that consent
 * is denied, and removes cookies of denied categories.
 * @param {{ analytics: boolean, marketing: boolean }} categories
 * @param {boolean} cookieless Advanced consent mode: run GA4 and Clarity without consent.
 */
export default function applyConsent(categories, cookieless = false) {
  const analytics = categories.analytics === true;
  const marketing = categories.marketing === true;
  const choice = { analytics, marketing };
  updateGoogleTag(choice, cookieless || analytics || marketing);
  updateClarity(choice, cookieless || analytics);
  updateOpenAIPixel(choice);
  if (!analytics) clearCookies(COOKIES.analytics);
  if (!marketing) clearCookies(COOKIES.marketing);
}
