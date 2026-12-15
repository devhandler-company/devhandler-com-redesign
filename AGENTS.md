# AGENTS.md

Edge Delivery Services. Read a block first. Omissions are in the repo or known.

## Avoid
- `scripts/aem.js` is vendored. Never edit.
- Markup comes from the backend. `curl localhost:3000/x.plain.html` first.
- `buildAutoBlocks` rewrites content before your block runs.
- Authors omit and add cells. Decorate defensively.
- No build step; devDependencies only.
- Scope CSS to `.blockname`; `-wrapper`/`-container` are section classes.
- `fragment/fragment.js` is the only cross-block import. Otherwise use `/scripts/`.

## Outdated
- `fstab.yaml`, `helix-query.yaml`, `paths.json` are retired. Config lives at tools.aem.live.

## Figma tokens
- Use semantic properties from `styles/tokens.css` and type properties from `styles/typography.css`; avoid raw values and primitive tokens when a semantic token exists.
- Use `tokens/figma-variables.json` and `tokens/figma-text-styles.json` only to trace Figma names, modes, and source IDs. These files and their CSS outputs are generated; do not hand-edit them.
- Token exports do not describe component layout. For components such as `Case/Services`, inspect the selected Figma node or screenshot and the authored `.plain.html` markup.
- Re-export only when Figma variables or text styles change.

## Remember
- `npx -y @adobe/aem-cli up`: local code, previewed content.
- Merging `main` ships code; content publishes separately.
- A PR without a `{branch}--{repo}--{owner}.aem.page/{path}` link is rejected.
- Branch names become a DNS label `{branch}--devhandler-com-redesign--devhandler-company` (max 63 chars, see aem.live/docs/network-profile), so a branch is at most 18 chars: lowercase `a-z`, `0-9` and single hyphens only. No `/`, `_`, `.`, uppercase, `--`, or leading/trailing hyphen. One branch per feature or fix (aem.live/docs/staging). Good: `footer-tb-badge`, `fix-hero-cta`. Bad: `feature/footer-badge`, `Footer_Badge`, `techbehemoths-footer-badge`.
- All committed files are served. Use `.hlxignore`.
- Skills: `/plugin marketplace add adobe/skills`, then `aem-edge-delivery-services` (24 skills, incl. `docs-search`).

## Content authoring
- Content is native Google Docs/Sheets in the site's Drive root; code never creates pages. Doc name → URL slug.
- Contracts: `docs/blog-articles.md` (blog), `styles/*.md` (page templates), `blocks/*/README.md` (block tables).
- New page = copy an existing page of the same template. Native headings and tables only; no Markdown typed into Docs.
- Never invent claims, metrics, quotes, authors or dates; they come from the requester or approved content.
- Preview/publish: `.claude/skills/aem-preview-publish`. Publish only explicitly named paths; never `/drafts`, `/tools` or test pages.
- Shared docs (`nav`, `footer`, `fragments/contact-form`, `metadata`, `redirects`, `authors`) affect every page: confirm before publishing.
- The Claude Project "DevHandler Website" mirrors these docs; re-sync it when they change.
