# Hero

Home, Services, Blog, About and Case Study hero variants with one Google Docs table
for every viewport. Content remains in the document; JavaScript groups it for
layout. The existing Home contour animation remains independent of its content.

## Home statistics and trust badges

Keep the existing **Hero (home)** table and its Content row. Below Content,
use `Stat` rows with value, label and optional explanation in separate cells.
Trust rows hold a bold brand name followed by a normal description paragraph.
For a four-column native Docs table, merge the last three cells of Content and
Trust rows; only Stat rows need the separate cells shown below.
Merge the whole first row and name it **Hero (home)**. The column headings in
the example below are explanatory; do not add them as a row in the native Doc.

| Row label | Value / content | Metric label | Optional explanation |
| --- | --- | --- | --- |
| Content | Existing H1, description and CTA paragraphs (merged content cells) | | |
| Stat | 25+ | projects | |
| Stat | 8 | certifications | Adobe AEM Sites, held by our engineers |
| Stat | 35+ | specialists | Engineering, QA, DevOps and delivery |
| Trust | **Adobe**, then a separate paragraph: Silver Partner (merged content cells) | | |
| Trust | **Clutch**, then a separate paragraph: 5.0 rating (merged content cells) | | |

These figures and credential labels come from the November 2026 design.
They remain authored claims. The block does not insert a missing Adobe claim
or invent metrics. An optional explanation can be omitted; a Stat row without
both a value and label is skipped. Extra Stat rows wrap on desktop. A document
with only metrics, only Trust rows, or neither remains readable.
Paragraphs, soft breaks and nonbreaking spaces inside metric cells are
normalized to spaces, preserving words without carrying rich formatting into metrics.

For compatibility, existing Trust rows whose bold title starts with a number,
such as **25+ projects**, are rendered as metrics on Home. Their existing
explanation paragraphs are preserved. This includes the old `Trust (desktop)`
row, whose metric now appears at every width. Do not duplicate a legacy metric
as a Stat row: either keep the existing numeric Trust rows or replace them.
Other hero variants retain their existing Trust handling.

With metrics present, Adobe and Clutch Trust titles use the existing
`badge-adobe-silver.webp` and `badge-clutch.webp` assets automatically. An
authored inline image takes precedence. The generated logos have empty alt
text because the adjacent authored brand title supplies their accessible name.
Keep titles and descriptions in native Docs paragraphs, with the title bold.
Put an optional custom logo in its own paragraph, with appropriate alt text.
Native Docs picture wrappers and optional image links remain supported; a
linked image needs meaningful alt text so its destination has an accessible name.

Any hero Trust card for Clutch (Home and About) also loads the official Clutch
review badge (widget type 2, dark variant, company 2366887) after the page has
loaded. A card counts as Clutch when its bold title is **Clutch** or its logo
path contains `clutch` (About uses `/blocks/hero/badge-clutch.webp` without a title). The badge overlays the
card only once its iframe has loaded; until then, or if the script is blocked,
the authored logo, **Clutch** title and rating remain visible. The rating and
review count inside the badge come from Clutch, not from the Doc.

Desktop uses three metrics across a bordered panel and a badge column on the
right. Mobile stacks the metrics, then places badges in two columns. The
mobile panel intentionally retains the desktop dark surface and readable
labels: the supplied mobile export has a white panel with invisible labels.
Values and labels form a definition list; static metrics add no keyboard stops.
Long text wraps, and forced-colors mode retains visible figures.

The current preview document already has the three figures in numeric Trust
rows but has no Adobe Trust row. Add **Adobe / Silver Partner** before the
Clutch row to complete the composition, or replace the proof rows with the
table above. Convert/import as a native Google Doc, Preview, and inspect the
actual `/index.plain.html`. A local authoring sample is not proof of that
native Docs roundtrip. Code and content ship separately.

## Services variant

Create a two-column table headed **Hero (services)**, with merged heading cells.
It uses the same Content row and CTA formatting as the home variant:

| Label | Content |
| --- | --- |
| Eyebrow | Adobe Services. Optional plain text; displayed as an overline, not a heading. |
| Content | One Heading 1, a normal description paragraph, then CTA links in separate paragraphs. Bold links are primary; italic or unformatted standalone links are secondary. |

Suggested content:

> Six ways we take AEM<br>off your critical path

Use one Heading 1 with a soft line break after “AEM” to match the desktop
composition. Enter the description as one paragraph without forced line breaks:

> Pick by problem, not by package. Every service page states what it covers, who runs it and what changes in your delivery.

Suggested CTAs: **Discuss your AEM challenge** and *Book a free AEM audit*.
Set real destinations in the document; the block does not supply URLs. Text,
formatting, link destinations, and new-tab choices remain authored content.
An empty Eyebrow row is omitted. One or no CTA is supported without an empty
actions container. Services does not require Background, Badges, or Trust rows.

The Services variant has a full-width dark surface, a centered 1200 px content
grid, and left-aligned copy. At 1440 px, content begins 120 px from the edge.
Below 600 px the CTAs stack; from 600 px they share a row when space permits.
The heading scales at 600 and 900 px, and content determines the section height.
The current Services mobile export defines the compact 390 px layout.
Breadcrumbs and the following statistics section are separate
content and are not generated by this block.

Keep the Hero in its own EDS section using an unformatted `---` paragraph after
the table. Use native Google Docs formatting, not literal Markdown markers.
Do not use both `home` and `services` on the same table. Plain **Hero** and
**Hero (home)** retain their existing appearance and behavior.

## Blog variant

Use **Hero (blog)** for the Blog introduction. It reuses the Services text-hero
decorator, breadcrumbs and responsive typography. There is no second hero block
or separate Blog JavaScript. One two-column Google Docs table serves all widths;
merge its heading cells and author these named rows:

| Label | Content |
| --- | --- |
| Breadcrumbs | A linked Home paragraph, then an unlinked Blog paragraph. Use the actual homepage URL. |
| Eyebrow | Blog, as normal text. Use Insights instead if that is the approved overline. |
| Content | One native Heading 1: What we learned, a soft line break, then shipping Adobe platforms. Follow with the lead as a normal paragraph. |

Lead copy:

> Architecture decisions, migration trade-offs and delivery practice — written by the engineers and architects who run these projects, not by a content agency.

Breadcrumbs and Eyebrow are optional. The current crumb receives
`aria-current="page"`. Keep the lead inside Content; do not give it heading
formatting. Use a soft break inside the one H1 rather than two headings.
No Background, Badges, Trust or CTA rows are needed for this composition.
Separate the following section with a standalone unformatted `---` paragraph.

Both **Hero (services)** and **Hero (blog)** use a solid dark background by
default and support a CSS custom property for its color:

```css
.hero.blog {
  --hero-background-color: var(--bg-hero-dark);
}

/* Let the containing page/section background show through instead. */
.hero.blog {
  --hero-background-color: transparent;
}
```

Choose one rule or scope overrides to a page/section class. This is a CSS setting,
not an authored Background row: Background rows remain image URLs. Blog keeps
the Services mobile layout; on desktop it gives breadcrumbs more space above
and lets the title/lead use the content grid width. Existing Services appearance
stays the same unless its background property is explicitly overridden.

For local checks, use the AEM development proxy with previewed Blog content.
After authoring, preview the native Doc and inspect its plain HTML; a local
sample alone does not prove a Google Docs roundtrip.

## Case Study variant

Use **Hero (case)** in a `case-study-page` document. The named two-column rows
are Breadcrumbs, Eyebrow, Content, Tags and Image. Content holds the page's one
native Heading 1 and description; bold heading text receives the blue accent.
Breadcrumbs are separate linked paragraphs followed by the unlinked current
page. Tags are a native bullet list. Image holds an inline image with meaningful
alt text. Optional rows may be omitted.

The page stylesheet arranges tags above the desktop title and below mobile
copy. It keeps one authored story and wraps tags rather than clipping them.
**Hero (case, desktop-media)** hides the illustration on mobile. Add
`placeholder-media` only while the artwork is missing: an ordinary Image-row
paragraph then labels the placeholder. Remove these modifiers when approved
artwork should appear at every width. Foreground images use the existing EDS
image optimizer with 750 px mobile and 850 px desktop sources. The hidden
mobile image retains native lazy loading and does not delay the title; it
loads normally when the viewport changes to desktop. Native Docs images use
lazy loading; manually authored eager images may request before decoration.

### Animated hero media

The Image row also accepts a looping animation. In the same cell put the
poster picture (inline image with meaningful alt text) and, as a separate
paragraph, the video path:

| Label | Content |
| --- | --- |
| Image | Poster PNG, then `/videos/<case>-hero.mp4` as text or a link |

Use the **black** H.264 MP4 export (640 x 960, 24 fps, `*_hero_loop_black.mp4`). It
plays in every browser, and the AEM backend publishes it (it rejects `.webm`).
The loop is rendered on black, so the block blends it with `mix-blend-mode: screen`
and the black disappears on the dark hero. Do not use an opaque video on a light
surface. Videos live in the Drive `videos/` folder and must be previewed/published
like any other asset; a full `https://` URL works too. A paragraph that holds only
an `.mp4` (or `.webm`) URL is taken as a source, plain text or link alike.

The poster stays the LCP image and the fallback. The video sits above it, is
muted, loops and plays inline, and starts loading only when the media slot is
visible (so `desktop-media` pages never download it on mobile). It is not created
at all with `prefers-reduced-motion: reduce` or Save-Data, and a failed load
keeps the poster. With alt text the video is exposed as an image with that
label; without it, it is hidden from assistive technology. A video link without
a poster still works but has no fallback image. Do not author the GIF export:
it is 360 x 540 and several times heavier.

The [Case Study authoring guide](../../styles/case-study.md) describes the full
page, document metadata and content approval requirements.

## Legacy Home authoring

Create a two-column table headed **Hero (home)** (merge the heading cells). Each row
below has a plain-text label in the first cell and content in the second:

| Label | Content |
| --- | --- |
| Background | Paste `/blocks/hero/hero-sphere.webp` as plain text; a hyperlink is not required. A full HTTPS image URL or link also works. An inserted image works too, but the browser may preload it on mobile before decoration. |
| Content | One Heading 1, a normal paragraph, then CTA links in separate paragraphs. Bold links are primary; italic or unformatted standalone links are secondary. |
| Badges | Insert the partner and certification images, in order, with meaningful alt text. Optional. |
| Trust (desktop) | Bold title **Adobe**, then a normal paragraph `Bronze Solution Partner`. This optional row is omitted on mobile, where the badge already conveys the same claim. |
| Trust | Bold title **Clutch**, then `5.0 · 10 reviews`. |
| Trust | Bold title **Certified**, then `Adobe-certified engineers`. |
| Trust | Bold title **NDA**, then `Signed before discovery`. |

The `home` variant is opt-in: plain **Hero** tables retain their original
decoration and styling on other pages. Home selectors are scoped to `.hero.home`;
the wrapper reset applies only to a wrapper containing that variant.

Repeat `Trust` rows as needed. Labels are case-insensitive and tolerate extra
whitespace, line breaks and nonbreaking spaces. Empty optional rows
are omitted. Keep the background in its own row; there is no need for a
second mobile document or duplicated heading. The old single-cell image plus
heading structure remains supported during content rollout.

Heading copy:

> Hey there. We’re {DevHandler}.
> The Adobe consulting company.

Use soft line breaks after “Hey there.” and “We’re {DevHandler}.”. Bold
`{DevHandler}` and `Adobe` for the blue accent. The decorator groups the final
line for its compact mobile width; the text remains one accessible Heading 1.

Description:

> We take AEM off your critical path — architecture, delivery and day-to-day
> operations, run by Adobe-certified engineers.

Suggested CTA labels: **Discuss your AEM challenge** and *Book a free AEM audit*.
Set their real destinations in the document. The block does not invent contact
or booking URLs. Use the same labels at all widths; the mobile design omits
“your”, but keeping a single authored link avoids duplicate accessible controls
and responsive content configuration for one word.

Badge assets supplied with this implementation:

- `/blocks/hero/adobe-partner.png`: alt `Adobe Bronze Solution Partner`, 414 × 132
  source pixels, displayed at 138 × 44 CSS pixels.
- `/blocks/hero/adobe-certified.png`: alt `Adobe Certified Expert`, 132 × 132
  source pixels, displayed at 44 × 44 CSS pixels.

Insert images in Docs rather than pasting their URLs as body text. Authors can
replace them with higher-resolution approved assets without changing the code.
The PNGs are separately supplied 3× Figma exports, with metadata stripped but no
resampling. They are not screenshot crops or recreated logos. The sphere WebP
is derived from the separately supplied `circle_1.png`: its dark matte is removed
and the monochrome relief is encoded as transparency. It uses normal compositing,
without CSS masks or blend modes, so rectangular asset edges cannot tint the
page gradient.

Place a normal paragraph containing `---` outside and after the Hero table when
the next block needs its own EDS section. Keep it unformatted. Do not add a
second H1 on the page or use headings for descriptions.

For Google Docs, use actual Heading 1 and bold/italic formatting, not literal
Markdown `#`, `**`, or `*` characters. Insert each badge as an inline image (not
a drawing, floating image, or smart chip), set its alt text, and preserve its
aspect ratio. CTA destinations must be real approved URLs; the local sample
destinations are placeholders. Use a native Google Doc and Preview with Sidekick;
uploading an HTML/DOCX file alone does not publish EDS content.

## Responsive and accessibility contract

- Current Home document: omit Background and Badges. The page uses its existing
  gradient/contour background, metrics and authored Trust rows. Legacy asset
  rows remain supported by decoration but hidden by the page composition.
- Mobile: heading, description, stacked CTAs, vertical statistics and two badge columns.
- Desktop: heading, copy and CTAs on the 1200 px grid, then statistics and badges.
- Content determines height; longer text wraps without fixed-height clipping.
- Links retain authored URLs, labels and `rel`; new-tab links get `noopener
  noreferrer`. Keyboard focus is visible. There are no scripted key handlers.
- The background is decorative. Authored badge images need appropriate alt text;
  generated brand logos are decorative alongside their visible brand names.
- Reading order matches content order, with no duplicated responsive links.

## Verification and rollout

When this variant is in the first section, the page loader starts only its
above-the-fold font faces early and preloads an authored Background URL for
desktop. Inserted pictures retain their normal responsive sources. A malformed
URL or failed font request must not prevent the page from rendering. Header
space is reserved by the eager stylesheet at its final responsive height.

Run `npm run lint`, then verify the same document at 390 and 1440 px, intermediate
widths, and an ultrawide viewport. Check Tab/Shift+Tab, focus/hover, long copy,
missing optional rows, original single-cell markup, and image failures.

Local fixture screenshots prove layout and decoration, not Google Docs parsing.
After authoring and Preview, inspect `/index.plain.html` and repeat the browser checks
against that actual markup before calling content integration complete. Code
and content publish independently; a local branch is not an AEM branch preview
until it has been pushed.
