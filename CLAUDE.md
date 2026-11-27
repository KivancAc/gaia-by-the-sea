# CLAUDE.md — Gaia by the Sea

This file provides guidance to Claude Code when working in this repository. Fill in every `TODO` as soon as it is known; the agents in `.claude/agents/` read their rules from this file and from `docs/spec.md`.

## Project

The public website of Gaia by the Sea, an eleven-suite, adults-only boutique hotel near Alaçatı on the Aegean coast, with the Ritüel restaurant and a private wharf. It shows the suites, dining, the sea and how to get there, in Turkish and English (language picked by visitor location, with a manual switch). Visitors can check availability and book directly, send a contact form and browse a photo gallery, so the hotel takes direct bookings instead of relying only on OTAs. The visual design and tokens come from Claude Design (`docs/design/`).

- Spec / business rules: `docs/spec.md` (the source of truth; agents check code against it)
- Status and roadmap: `docs/status.md` (kept current by the `plan` agent)
- Designs: `docs/design/README.md` (links to the Claude Design pages)
- Decisions: `docs/decisions/` (one short file per decision)

## Stack

TODO: framework(s), language, database, hosting, external APIs. Example: Next.js 15 (App Router, TypeScript) · Postgres via Prisma · Vercel.

## Commands

```bash
# TODO — fill in once the project is scaffolded
# dev:    ...
# build:  ...
# test:   ...
# lint:   ...
```

## Architecture

TODO: folders and what lives where; main modules and the direction data flows between them; rules such as "UI never calls the database directly".

## Code style

TODO: formatter/linter settings, naming, strict typing rules.

## Working rules

- Models: the main session codes on Opus 5.5 (`.claude/settings.json`). Review runs on Fable 5.2: the `architect`, `code-reviewer` and `security` agents set `model: fable`. Always hand design review, code review and security review to those agents; do not review your own code inline and call it reviewed.
- One branch per change; `main` stays deployable.
- Plan before building anything non-trivial: `architect` reviews the design first.
- After code is written: `code-reviewer`, then `security` for anything touching auth, data, payments or secrets, then `test-writer`.
- After each task: `plan` updates `docs/status.md`.
- Never commit secrets. `.env` is ignored; `.env.example` lists the variable names with placeholders.
- Ask before anything hard to undo or outward-facing: deploys, pushes, database migrations on real data, emails or messages to clients.
- "Done" means verified: build passes, tests pass, and the change was seen working (screenshot or real request), not only written.
