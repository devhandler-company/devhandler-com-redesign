# Campaign landing page

For pages reached from ads, not from the site navigation. Metadata:
`Template: service-detail-page, landing-page, no-form` and `Robots: noindex, nofollow`.
Do not link the page from nav, footer, `/services` or the blog. Do not block it in
`robots.txt`: Google Ads must be able to crawl it.

`styles/landing.css` loads after `service-detail.css`. The header keeps only the logo. On
mobile, `scripts/landing-page.js` repeats the first button that leads to an on-page form as a
sticky bar and hides it while a form is on screen.

Partner and proof badges are the Hero `Trust` rows used on About. On mobile they move below the
form.

| Section style | Id | Blocks |
| --- | --- | --- |
| service-detail-hero, landing-hero | hero-form | Hero (services, about) with Trust rows for the badges, Form (lead, compact) |
| service-detail-challenges | | Section Intro, Cards (challenge), bold CTA link |
| landing-compare | | Section Intro, Table (comparison); the last column is highlighted |
| service-detail-process | | Section Intro with CTA, Process |
| service-detail-reasons | | Section Intro, Cards (reason) |
| landing-formats | | Section Intro, Router, bold CTA link |
| landing-cases | | Section Intro, inline image, List |
| service-detail-faq | | Section Intro, FAQ (first-open) |
| service-detail-form | contact-us-form | Form (lead, full) |

Both Ids are required: without one on the hero, the header gives the first form
`contact-us-form` and the CTAs stop there. The Id is also `form_id` in the GA4
`generate_lead` event, so the two forms can be compared.
