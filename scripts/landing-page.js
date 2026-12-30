/**
 * Mobile sticky CTA for campaign landing pages. Repeats the page's first button that leads to
 * a form on the page, and steps aside while a form is on screen.
 * @param {Element} main The main element
 */
export default function addStickyCta(main) {
  const source = [...main.querySelectorAll('a.button[href*="#"]')]
    .find((link) => document.getElementById(link.hash.slice(1))?.querySelector('form'));
  if (!source || document.querySelector('.landing-sticky')) return;

  const bar = document.createElement('div');
  bar.className = 'landing-sticky';
  const link = document.createElement('a');
  link.className = 'button primary';
  link.href = source.hash;
  link.textContent = source.textContent.trim();
  bar.append(link);
  bar.hidden = true;
  main.append(bar);

  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    });
    bar.hidden = visible.size > 0;
  });
  main.querySelectorAll('.form').forEach((form) => observer.observe(form));
}
