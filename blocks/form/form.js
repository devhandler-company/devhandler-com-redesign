const DEFAULT_THANK_YOU_HEADING = 'Thanks for reaching out!';
const DEFAULT_THANK_YOU_MESSAGE = 'We’ve received your message and will be in touch within 24 hours.';
const DEFAULT_SUBMIT_LABEL = 'Submit';
const DEFAULT_SCHEDULE_LABEL = 'Schedule a call';
const ERROR_MESSAGE = 'Something went wrong. Please try again.';
// Honeypot: humans never see this field, simple bots fill every input.
const HONEYPOT_NAME = 'website';
// Form (lead): campaign landing pages ask for less than the shared contact form.
const LEAD_ROLES = ['A team that runs AEM', 'An agency or integrator'];
const LEAD_TIMELINES = ['This month', 'This quarter', 'Later', 'Not sure'];
const LEAD_PLACEHOLDER = 'Our release is blocked by..., we have two AEM engineers';

let instanceCount = 0;

/** Read authored key/value rows into a lookup keyed by normalized label text. */
function readConfig(block) {
  const config = {};
  [...block.children].forEach((row) => {
    const [labelCell, valueCell] = row.children;
    const label = labelCell?.textContent.trim().toLowerCase();
    if (label) config[label] = valueCell;
  });
  return config;
}

function textOf(cell) {
  return cell?.textContent.trim() || '';
}

function linkOf(cell) {
  return cell?.querySelector('a[href]') || null;
}

function urlOf(cell) {
  const link = linkOf(cell);
  return link ? link.getAttribute('href') : textOf(cell);
}

function safeURL(value) {
  const raw = value?.trim();
  if (!raw || /[{}]/.test(raw)
    || (/^https?:/i.test(raw) && !/^https?:\/\/[^/\s?#]/i.test(raw))) return '';
  try {
    const url = new URL(raw, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function buildEyebrow(config) {
  const text = textOf(config.eyebrow);
  if (!text) return null;
  const eyebrow = document.createElement('p');
  eyebrow.className = 'form-eyebrow';
  eyebrow.textContent = text;
  return eyebrow;
}

/**
 * Unwrap a cell's single authored paragraph so inline markup can be reused as-is.
 */
function inlineNodesOf(cell) {
  if (!cell) return [];
  const paragraphs = [...cell.querySelectorAll(':scope > p')];
  if (paragraphs.length === 1) return [...paragraphs[0].childNodes];
  return [...cell.childNodes];
}

function buildTitle(config) {
  const title = document.createElement('h2');
  title.className = 'form-title';
  const nodes = inlineNodesOf(config.title);
  if (nodes.length) title.append(...nodes);
  else title.textContent = 'Here’s what happens after you...';
  return title;
}

/**
 * Read badge items from the Labels cell. Authors sometimes format this as a real
 * bullet list, but often just as separate lines/paragraphs — support both.
 */
function readLabelItems(cell) {
  if (!cell) return [];
  const listItems = [...cell.querySelectorAll('li')];
  const paragraphs = [...cell.querySelectorAll('p')];
  let source = [cell];
  if (listItems.length) source = listItems;
  else if (paragraphs.length) source = paragraphs;

  return source
    .flatMap((element) => {
      const copy = element.cloneNode(true);
      copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
      return copy.textContent.split(/\r?\n/);
    })
    .map((text) => text.trim())
    .filter(Boolean);
}

function buildLabels(config) {
  const items = readLabelItems(config.labels);
  if (!items.length) return null;

  const list = document.createElement('ul');
  list.className = 'form-labels';
  items.forEach((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    list.append(item);
  });
  return list;
}

function buildAfterText(config) {
  const text = textOf(config['after label text']);
  if (!text) return null;
  const paragraph = document.createElement('p');
  paragraph.className = 'form-after-text';
  paragraph.textContent = text;
  return paragraph;
}

/** Optional rich-text row: keeps authored links, for example "Prefer to talk now? Book a call". */
function buildRichText(cell, className) {
  if (!textOf(cell)) return null;
  const paragraph = document.createElement('p');
  paragraph.className = className;
  paragraph.append(...inlineNodesOf(cell));
  paragraph.querySelectorAll('a').forEach((link) => {
    const href = safeURL(link.getAttribute('href'));
    if (!href) {
      link.replaceWith(...link.childNodes);
      return;
    }
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });
  return paragraph;
}

function buildIntro(config) {
  const intro = document.createElement('div');
  intro.className = 'form-intro';
  [
    buildEyebrow(config),
    buildTitle(config),
    buildLabels(config),
    buildAfterText(config),
    buildRichText(config['secondary line'], 'form-secondary-line'),
  ]
    .filter(Boolean)
    .forEach((element) => intro.append(element));
  return intro;
}

function buildField(tag, type, name, labelText, required, instanceId, labelled) {
  const wrapper = document.createElement('div');
  wrapper.className = 'form-field';
  const fieldId = `form-${instanceId}-${name}`;

  const label = document.createElement('label');
  label.className = 'form-field-label';
  label.textContent = labelText;
  label.htmlFor = fieldId;

  const field = document.createElement(tag);
  field.id = fieldId;
  field.name = name;
  field.className = 'form-input';
  if (tag === 'input') field.type = type;
  const placeholders = {
    name: '{full name}', phone: '{phone}', email: '{email}', industry: '{industry}', description: '{message}',
  };
  field.placeholder = labelled ? placeholders[name] : labelText;
  const autocomplete = {
    name: 'name', phone: 'tel', email: 'email',
  };
  if (autocomplete[name]) field.autocomplete = autocomplete[name];
  if (required) field.required = true;

  wrapper.append(label, field);
  return wrapper;
}

function buildConsent() {
  const wrapper = document.createElement('div');
  wrapper.className = 'form-consent';

  const label = document.createElement('label');
  label.className = 'form-consent-label';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'privacy';
  checkbox.required = true;

  const text = document.createElement('span');
  const link = (href, linkText) => {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = linkText;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  };
  text.append(
    'I accept the ',
    link('/privacy', 'Privacy Policy'),
    ' and ',
    link('/privacy#tracking-technologies-and-cookies', 'Cookie Policy'),
    '*',
  );

  label.append(checkbox, text);
  wrapper.append(label);
  return wrapper;
}

/**
 * Off-screen trap field. Not display:none, because some bots skip hidden inputs.
 * Out of tab order and hidden from assistive tech so real visitors never reach it.
 */
function buildHoneypot(instanceId) {
  const wrapper = document.createElement('div');
  wrapper.className = 'form-hp';
  wrapper.setAttribute('aria-hidden', 'true');

  const fieldId = `form-${instanceId}-${HONEYPOT_NAME}`;
  const label = document.createElement('label');
  label.htmlFor = fieldId;
  label.textContent = 'Leave this field empty';

  const field = document.createElement('input');
  field.type = 'text';
  field.id = fieldId;
  field.name = HONEYPOT_NAME;
  field.tabIndex = -1;
  field.autocomplete = 'off';

  wrapper.append(label, field);
  return wrapper;
}

function buildFields(instanceId, labelled) {
  const fields = document.createElement('div');
  fields.className = 'form-fields';
  fields.append(
    buildField('input', 'text', 'name', 'Full name*', true, instanceId, labelled),
    buildField('input', 'tel', 'phone', 'Phone number', false, instanceId, labelled),
    buildField('input', 'email', 'email', 'Enter your email*', true, instanceId, labelled),
    buildField('input', 'text', 'industry', 'Enter your project industry', false, instanceId, labelled),
    buildField('textarea', null, 'description', 'Describe your project', false, instanceId, labelled),
    buildConsent(),
    buildHoneypot(instanceId),
  );
  return fields;
}

function buildSelect(name, labelText, options, required, instanceId) {
  const wrapper = buildField('select', null, name, labelText, required, instanceId, false);
  const select = wrapper.querySelector('select');
  select.removeAttribute('placeholder');
  const prompt = new Option('Select an option', '');
  prompt.disabled = required;
  select.append(prompt, ...options.map((option) => new Option(option, option)));
  select.value = '';
  return wrapper;
}

/** Email, role and problem; `full` adds the team size and the timeline. */
function buildLeadFields(instanceId, full) {
  const fields = document.createElement('div');
  fields.className = 'form-fields';
  const email = buildField('input', 'email', 'email', 'Work email*', true, instanceId, false);
  email.querySelector('input').placeholder = 'name@company.com';
  const problem = buildField('textarea', null, 'description', 'What needs solving or fixing*', true, instanceId, false);
  problem.querySelector('textarea').placeholder = LEAD_PLACEHOLDER;
  fields.append(email, buildSelect('role', 'I am*', LEAD_ROLES, true, instanceId), problem);
  if (full) {
    const team = buildField('input', 'text', 'team', 'Team size on your side', false, instanceId, false);
    team.querySelector('input').placeholder = '';
    fields.append(team, buildSelect('timeline', 'Timeline', LEAD_TIMELINES, false, instanceId));
  }
  fields.append(buildConsent(), buildHoneypot(instanceId));
  return fields;
}

/**
 * The contact Worker requires a name and emails only name, phone, email, industry and
 * description, so the lead answers travel inside the description.
 */
function toLeadPayload({
  role, team, timeline, description, ...data
}) {
  const details = [
    ['I am', role],
    ['Team size', team],
    ['Timeline', timeline],
    ['Page', window.location.pathname],
  ].filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value.trim()}`);
  return {
    ...data,
    name: data.email,
    industry: 'Not asked on this form',
    description: `${description.trim()} [${details.join(' | ')}]`,
  };
}

function buildActions(config) {
  const actions = document.createElement('div');
  actions.className = 'form-actions';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'form-submit';
  submit.textContent = textOf(config['submit label']) || DEFAULT_SUBMIT_LABEL;
  actions.append(submit);

  const scheduleLink = linkOf(config['schedule link']);
  const scheduleURL = safeURL(scheduleLink?.getAttribute('href'));
  if (scheduleURL) {
    const schedule = document.createElement('a');
    schedule.className = 'form-schedule';
    schedule.href = scheduleURL;
    schedule.target = '_blank';
    schedule.rel = 'noopener noreferrer';
    schedule.textContent = scheduleLink.textContent.trim() || DEFAULT_SCHEDULE_LABEL;
    actions.append(schedule);
  }

  return actions;
}

function buildError() {
  const error = document.createElement('p');
  error.className = 'form-error';
  error.setAttribute('role', 'alert');
  error.textContent = ERROR_MESSAGE;
  error.hidden = true;
  return error;
}

function buildThankYou(config) {
  const thankYou = document.createElement('div');
  thankYou.className = 'form-thank-you';

  const heading = document.createElement('h3');
  heading.tabIndex = -1;
  heading.textContent = textOf(config['thank you heading']) || DEFAULT_THANK_YOU_HEADING;

  const message = document.createElement('p');
  message.textContent = textOf(config['thank you message']) || DEFAULT_THANK_YOU_MESSAGE;

  thankYou.append(heading, message);
  return { thankYou, heading };
}

function showThankYou(form, config) {
  const { thankYou, heading } = buildThankYou(config);
  form.replaceWith(thankYou);
  heading.focus();
}

function handleSubmit(form, endpoint, config, toPayload = (data) => data) {
  const renderedAt = Date.now();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    // Bot filled the trap: pretend it worked, send nothing, track nothing.
    if (form.elements[HONEYPOT_NAME]?.value) {
      showThankYou(form, config);
      return;
    }

    const submit = form.querySelector('.form-submit');
    const schedule = form.querySelector('.form-schedule');
    const error = form.querySelector('.form-error');
    error.hidden = true;
    submit.disabled = true;
    if (schedule) schedule.setAttribute('aria-disabled', 'true');

    try {
      const data = toPayload(Object.fromEntries(new FormData(form).entries()));
      // Time on form, checked by the Worker: instant submits are scripts.
      data.elapsed = Date.now() - renderedAt;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`Submission failed: ${response.status}`);
      // GA4 only exists after analytics consent; without it this is a no-op.
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'generate_lead', {
          form_id: form.closest('.section')?.id || 'contact-form',
          page_path: window.location.pathname,
        });
      }
      // ChatGPT Ads conversion; window.oaiq only exists after consent.
      if (typeof window.oaiq === 'function') {
        window.oaiq('measure', 'lead_created', { type: 'customer_action' }, {
          event_id: `lead_${renderedAt}_${Math.random().toString(36).slice(2, 10)}`,
        });
      }

      showThankYou(form, config);
    } catch {
      error.hidden = false;
      submit.disabled = false;
      if (schedule) schedule.removeAttribute('aria-disabled');
    }
  });
}

export default function decorate(block) {
  if (block.querySelector(':scope > .form-card')) return;
  const config = readConfig(block);
  const endpoint = safeURL(urlOf(config.endpoint));
  instanceCount += 1;

  const card = document.createElement('div');
  card.className = 'form-card';

  const intro = buildIntro(config);

  const form = document.createElement('form');
  form.className = 'form-panel';
  const lead = block.classList.contains('lead');
  form.append(...[
    lead
      ? buildLeadFields(instanceCount, block.classList.contains('full'))
      : buildFields(instanceCount, block.classList.contains('labelled')),
    buildActions(config),
    buildRichText(config.microcopy, 'form-microcopy'),
    buildError(),
  ].filter(Boolean));

  const submit = form.querySelector('.form-submit');
  if (!endpoint) {
    submit.disabled = true;
  } else {
    handleSubmit(form, endpoint, config, lead ? toLeadPayload : undefined);
  }

  card.append(intro, form);
  block.replaceChildren(card);
}
