/*
 * Everything that needs the visitor's consent (analytics category). Only imported after opt-in,
 * or to clean up after a rejection or withdrawal. Add new tools here, never in head.html.
 */
import { loadScript } from './aem.js';
import startAnalyticsEvents from './analytics-events.js';

const GA_ID = 'G-MK7D7VGSZM';
const CLARITY_ID = 'u8imgeq07o';
const OAI_PIXEL_ID = 'DTh6kSLSsfHCAwtXEEsuh7';
const COOKIE_NAMES = [/^_ga/, /^_gid$/, /^_gat/, /^_clck$/, /^_clsk$/, /^CLID$/, /^ANONCHK$/, /^SM$/, /^MR$/, /^__oppref$/, /^__obref$/];

let gaStarted = false;
let clarityStarted = false;
let oaiStarted = false;

function startGoogleAnalytics() {
  window[`ga-disable-${GA_ID}`] = false;
  window.gtag('consent', 'update', { analytics_storage: 'granted' });
  if (gaStarted) return;
  gaStarted = true;
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  startAnalyticsEvents();
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`).catch(() => {
    gaStarted = false;
  });
}

const CLARITY_GRANTED = { ad_Storage: 'denied', analytics_Storage: 'granted' };
const CLARITY_DENIED = { ad_Storage: 'denied', analytics_Storage: 'denied' };

/** Clarity's queue stub. Calls made before the tag loads replay from window.clarity.q. */
function ensureClarityQueue() {
  window.clarity = window.clarity || function clarity() {
    // Clarity's queue needs the arguments object
    // eslint-disable-next-line prefer-rest-params
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
}

function startClarity() {
  ensureClarityQueue();
  window.clarity('consentv2', CLARITY_GRANTED);
  if (clarityStarted) return;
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
function startOpenAIPixel() {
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

export function enableAnalytics() {
  startGoogleAnalytics();
  startClarity();
  startOpenAIPixel();
}

function clearCookies() {
  const parts = window.location.hostname.split('.');
  const domains = ['', window.location.hostname];
  for (let i = 1; i < parts.length - 1; i += 1) domains.push(`.${parts.slice(i).join('.')}`);
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0].trim();
    if (!COOKIE_NAMES.some((pattern) => pattern.test(name))) return;
    domains.forEach((domain) => {
      const scope = domain ? `; domain=${domain}` : '';
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${scope}`;
    });
  });
}

export function disableAnalytics() {
  window[`ga-disable-${GA_ID}`] = true;
  if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
  if (window.clarity) window.clarity('consentv2', CLARITY_DENIED);
  // Also removes the pixel's __oppref and __obref cookies.
  if (window.oaiq) window.oaiq('consent', false);
  clearCookies();
}
