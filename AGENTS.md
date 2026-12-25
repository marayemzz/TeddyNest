<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## TeddyNest design-system rules

- Build screens only from `src/components/ds/*` and the tokens in `src/styles/tokens.css`. No raw hex colours or one-off sizes in feature code.
- A new visual element needs a Figma component first; then add it to `src/components/ds/` with the Figma name in its doc comment.
- The UI is Arabic and RTL. Use logical CSS properties (`inset-inline-*`, `padding-inline-*`), not left/right.
- Show numbers and dates with `ar()`, `fmtDate()` and `fmtTime()` from `src/lib/format.ts` (Arabic-Indic digits, as in Figma).
