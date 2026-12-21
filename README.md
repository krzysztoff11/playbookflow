# PlaybookFlow — Interactive SOP & Playbook Runner (Works with Whop)

**Live Interactive Demo:** https://playbookflow.vercel.app/discover

Turn messy Notion links, Google Docs, and static PDFs into **interactive, trackable step-by-step playbooks** directly inside your community hub.

Built by **KrisFal Tools** with Next.js App Router, `@whop/sdk`, Tailwind CSS, and Neon Postgres — designed with a **Zero-PII** architecture (only anonymous platform user IDs and step completion flags are stored).

## Key Features
- **Member Action Paths:** Phased checklists, time remaining estimates, embedded resource/Loom links, and 100% completion milestones.
- **Creator Studio:** Create and edit playbooks in-place, import from built-in templates, or import/export portable `.playbook.json` files.
- **Drop-Off Funnel Analytics (Zero PII):** See exactly which step causes members to stall so you can tighten onboarding and boost retention.
- **Sequential Phase Gating (Pro):** Require Phase 1 completion before unlocking Phase 2.

## Free Open-Source Playbook JSON Templates (`/templates`)
Import any template below into PlaybookFlow via **Creator Studio → Import JSON**:
1. [`templates/7-day-member-onboarding.playbook.json`](templates/7-day-member-onboarding.playbook.json) — 7-Day New Member Quickstart
2. [`templates/agency-client-kickoff.playbook.json`](templates/agency-client-kickoff.playbook.json) — Agency Retainer Client Kickoff SOP
3. [`templates/digital-product-launch.playbook.json`](templates/digital-product-launch.playbook.json) — Digital Product Launch Sprint
4. [`templates/cohort-accountability-week1.playbook.json`](templates/cohort-accountability-week1.playbook.json) — Cohort & Coaching Week-1 Activation

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000/discover` for an instant interactive preview, or configure `.env.local`:
```env
WHOP_API_KEY=...
NEXT_PUBLIC_WHOP_APP_ID=...
NEXT_PUBLIC_WHOP_COMPANY_ID=...
NEXT_PUBLIC_WHOP_PRO_PRODUCT_ID=...
DATABASE_URL=postgresql://...
```

## License
MIT — KrisFal Tools (`KRIS FAL LTD`).
