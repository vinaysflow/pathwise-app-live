# MyPathWiz

**AI-powered college planning for students who do not have a $30K counselor.**

MyPathWiz matches students to colleges and scholarships, scores true net cost, and coaches essays and next steps through Vid, the in-app AI counselor. The product name is **MyPathWiz**. This repository is still named `pathwise-app` from the earlier PathWise / PathWiz engineering name.

| | |
|---|---|
| Version | 2.31.8 |
| Live site | [mypathwiz.com](https://mypathwiz.com) |
| Repo | [github.com/vinaysflow/pathwise-app-live](https://github.com/vinaysflow/pathwise-app-live) |
| Default branch | `feature/capacitor-mobile` |
| Stack | React 18 · Vite 5 · TypeScript · Supabase · Stripe · Capacitor 8 |

Architectural decisions (why the system is shaped this way) live in **[docs/ARCHITECTURE_DECISIONS.md](docs/ARCHITECTURE_DECISIONS.md)**. Older markdown in the repo root is historical and often stale; trust this README, the ADR doc, and the code.

---

## What it does

- **School matching** — 6-dimension fit scores (academic, financial, program, campus, outcomes, activity) plus an Enhanced V2 scorer that uses College Scorecard / IPEDS fields.
- **Classification** — Reach / Match / Safety / Possible, separate from the fit score.
- **Cross-referenced recommendations** — school fit + scholarship fit + list balance in one recommendation. This is the product moat: “apply here, and these scholarships make net cost X.”
- **Scholarships and grants** — eligibility matching against the Supabase scholarship catalog.
- **Vid AI counselor** — grade-aware chat. PathWiz assembles student context; Vidya (the model backend) never talks to the database.
- **Essay coaching** — Socratic feedback through the same Vidya proxy (premium).
- **Application tracking** — lists, deadlines, essays, recommendations, goals, underclassmen assessments.
- **US and India** — one codebase, `VITE_MARKET=us|india`. India adds visa/TOEFL/parent-counselor surfaces.
- **Web + native** — Netlify SPA for web; Capacitor wrapper (`com.mypathwiz.app`) for iOS/Android.

### Pricing (as implemented)

| Plan | Price | Limits |
|------|-------|--------|
| Free | $0 | 5 schools, 5 scholarships, essays view-only, 5 counselor messages/day |
| Premium monthly | $5/mo | Unlimited lists, full AI essay + coaching, comparison, 30 counselor messages/day |
| Premium annual | $50/yr | Same as monthly; early-adopter cap of 500 |

Checkout is **web-only** (Stripe via Supabase Edge Functions). Native builds send users to mypathwiz.com rather than in-app purchase.

---

## Architecture (current)

```
                    ┌─────────────────────────────────────┐
                    │  React SPA (Vite + Tailwind)        │
                    │  Web: Netlify  ·  Native: Capacitor │
                    └─────────────────┬───────────────────┘
                                      │
              ┌───────────────────────┼───────────────────────┐
              ▼                       ▼                       ▼
     AuthContext              Service layer              storageAdapter
     (Supabase Auth,          matching, counselor,       web: localStorage
      email/password +         scholarships, stripe,      native: Preferences
      Google OAuth)            essays, schools
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                   ▼
            Supabase Postgres                    Edge Functions
            + RLS                                vidya-proxy
            schools, users,                      create-checkout-session
            scholarships, lists,                 stripe-webhook
            essays, goals                        delete-account
                    │                                   │
                    └───────────────┬───────────────────┘
                                    ▼
                              Vidya API (server-side only)
```

**Auth-required shell.** Protected routes need a real Supabase session. Guest mode is leftover UI, not a supported product path.

**AI boundary.** The browser never holds a Vidya API key. `CounselorService` and `VidyaService` call `VidyaProxyClient` → `supabase.functions.invoke('vidya-proxy')` with contract version `2026-03-02`.

---

## Repository layout

```
pathwise-app/
├── src/
│   ├── pages/                 # Route screens
│   ├── components/            # UI by domain (auth, essay, vid, layout, …)
│   ├── services/              # Business logic
│   │   ├── matching/          # 6D fit + Enhanced V2
│   │   ├── classification/    # Reach / Match / Safety
│   │   ├── recommendations/   # Cross-referenced engine
│   │   ├── scholarships/
│   │   ├── schools/           # Supabase school catalog
│   │   ├── counselor/         # Vid client + context assembly
│   │   ├── essays/vidya/      # Essay coaching client
│   │   ├── intelligence/      # Adapters (NoOp today) + circuit breaker
│   │   ├── india/             # India-market services
│   │   └── stripeService.ts
│   ├── contexts/AuthContext.jsx
│   ├── config/                # pricing.ts, market.ts
│   ├── lib/                   # supabase, storage, circuitBreaker
│   └── hooks/                 # useFeatureGate, useSubscription, …
├── supabase/
│   ├── migrations/            # Source of truth for schema
│   └── functions/             # Edge Functions (Deno)
├── ios/  android/             # Capacitor native projects
├── e2e/                       # Playwright
├── tests/synthetic/           # Scenario replay harness
└── docs/ARCHITECTURE_DECISIONS.md
```

---

## Quick start

**Prerequisites:** Node.js 18+, a Supabase project, Stripe keys if you need checkout.

```bash
git clone https://github.com/vinaysflow/pathwise-app-live.git
cd pathwise-app-live
git checkout feature/capacitor-mobile

npm install
cp .env.example .env
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at minimum.

npm run dev          # http://localhost:5173
```

Apply schema from `supabase/migrations/` in the Supabase SQL editor (or CLI), oldest to newest. Do **not** run random `.sql` files from `docs/`.

| Script | What it does |
|--------|----------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production bundle (obfuscated) |
| `npm test` | Vitest |
| `npm run test:synthetic` | Counselor/essay/onboarding scenario harness |
| `npm run test:e2e` | Playwright |
| `npm run cap:build` | Web build + Capacitor sync |

Set `VITE_DEV_BYPASS_GATES=true` in `.env.development` only if you need all premium features unlocked locally. That flag is not present in production builds.

---

## Matching engine

Two scoring systems run together (`calculateEnhancedMatchWithV2` in `src/services/matching/MatchingService.ts`):

**Traditional (0–100, then quality-adjusted and capped)**

| Dimension | Max |
|-----------|-----|
| Academic | 30 |
| Financial | 25 |
| Program | 20 |
| Campus | 15 |
| Outcomes | 10 |
| Activity | 10 |

**Enhanced V2 (0–60 → letter grade)** — Program 20, Financial 20, Outcomes 10, Diversity 10, using Scorecard/IPEDS fields (income-bracket net price, program earnings, demographics).

Classification (reach/match/safety) is a separate admission-probability pass in `src/services/classification/`. The cross-referenced engine in `src/services/recommendations/` is what turns those scores into “this school + these scholarships.”

---

## Data

| Source | Role |
|--------|------|
| Supabase `schools` | Production catalog (College Scorecard–derived; on the order of 1,000+ rows) |
| Supabase `scholarships` | Scholarship/grant catalog |
| `src/data/schools/schoolDatabase.ts` | Tiny local fallback (~10 schools). Dev can force it with `VITE_USE_LOCAL_SCHOOLS=true` |
| `public.users` | Profile + subscription columns; RLS on user-owned tables |

---

## Mobile

Capacitor app id `com.mypathwiz.app`. Native differs from web in a few places:

- Cold start hydrates Capacitor Preferences before React mounts (`src/lib/storage.ts`).
- `/` is a mobile welcome screen, not the marketing landing page.
- Google OAuth uses the deep link `com.mypathwiz.app://auth/callback`.
- iOS App Tracking Transparency gates Google Analytics (`src/lib/appTracking.ts`).
- Payments stay on the website.

---

## Environment

See `.env.example`. Required for a usable app:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Optional but used in production: Stripe publishable key + price IDs, Mixpanel, `VITE_MARKET`, `VITE_VID_V2_ENABLED`, `VITE_VID_PROMPT_VERSION`.

Never commit `.env`, `.env.local`, or `.env.*.local`.

---

## Deploy

Web ships through **Netlify** (`npm run build` → `dist/`). Production hosts: `mypathwiz.com`, `www.mypathwiz.com`. The `india-staging` Netlify context sets `VITE_MARKET=india`.

Supabase Edge Functions that must be deployed with the frontend:

- `vidya-proxy`
- `create-checkout-session` / `create-portal-session` / `stripe-webhook`
- `delete-account`
- `process-deadline-notifications` / `send-admin-notification`

---

## Documentation map

| Doc | Use |
|-----|-----|
| [docs/ARCHITECTURE_DECISIONS.md](docs/ARCHITECTURE_DECISIONS.md) | Why these shapes (ADRs) |
| [src/services/matching/README.md](src/services/matching/README.md) | Matching internals |
| `.env.example` | Env contract |
| `docs/IOS_ANDROID_APP_STORE_AND_TESTFLIGHT.md` | Store / TestFlight |

Treat `PRODUCT_ARCHITECTURE.md`, `CAPABILITY_STACK.md`, and most root-level `*_COMPLETE.md` files as snapshots from earlier phases. They disagree with the current code on guest mode, dimension counts, test totals, and branding.

---

## License and support

No `LICENSE` file is in this repository yet. Product support: the live site at [mypathwiz.com](https://mypathwiz.com). Issues: [GitHub Issues](https://github.com/vinaysflow/pathwise-app-live/issues).
