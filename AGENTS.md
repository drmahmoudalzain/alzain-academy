<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Al-Zain Academy project rules

- This repository is the new Next.js academy frontend. The legacy project is archived and must not be edited.
- Read `docs/00-ASSISTANT-HANDOFF.md`, `docs/01-FEATURE-GAP.md`, and `docs/tasks/README.md` before any work.
- Work only on one task from `docs/tasks/planned.md`, and only after moving it to `docs/tasks/in-progress.md`.
- Never add or edit tasks in `planned.md`. If a new task is needed, write a proposal in `docs/tasks/proposals.md` and stop.
- Never change task priorities, classifications, or acceptance criteria.
- Never edit these owner-controlled files without an explicit task: `docs/00-ASSISTANT-HANDOFF.md`, `docs/01-FEATURE-GAP.md`, `docs/02-UPDATE-LOG.md`, `docs/03-DEPLOYMENT.md`, `docs/tasks/planned.md`, `docs/tasks/proposals.md`, `.github/workflows/**`, `.firebaserc`, `firebase.json`, `.env`, `next.config.ts`, `package.json`.
- The current academy Supabase database is the only backend. Do not create staging databases or copy platform data.
- Run `npm run lint` and `npm run build` for code verification. Do not run manual/live acceptance tests; the owner handles them.
- You may deploy to Firebase after `npm run check` passes. Report the preview/live URL after deployment.
- Do not merge to `main` without owner approval.
- Keep tasks within 10–30 minutes. If a task is larger, stop and request a split.
