# Architecture Decision Records

**Product:** MyPathWiz (engineering repo: `pathwise-app`)
**Version this document describes:** 2.31.8
**Branch:** `feature/capacitor-mobile`
**Date:** 2026-08-25

These records describe decisions that are **visible in the current code**, not aspirations from older planning docs. Each ADR is: context → decision → why → consequences.

Related code is linked from [README.md](../README.md).

---

## ADR-001 — Customer brand is MyPathWiz; repo stays PathWise

**Status:** Accepted

**Context.** The project was built as PathWise / PathWiz. The live product, Capacitor app id, and production domain are MyPathWiz (`mypathwiz.com`, `com.mypathwiz.app`).

**Decision.** Keep the npm package and git history named `pathwise-app`. Use **MyPathWiz** in user-facing copy, store listings, and this README. Document the split instead of a disruptive rename.

**Why.** Renaming the package, storage keys (`pathwise_user_id`), and every internal import is high-risk for no user-facing gain.

**Consequences.** Docs, beta strings, and export titles still say PathWise in places. New UI copy should say MyPathWiz.

---

## ADR-002 — Auth-required app shell (guest is not a product mode)

**Status:** Accepted (supersedes earlier guest-first design)

**Context.** Early architecture stored a full guest profile in `localStorage` and treated signup as optional. `PRODUCT_ARCHITECTURE.md` still describes that model.

**Decision.** `ProtectedRoute` requires a real Supabase session. Profile completion is read from `AuthContext` (the `public.users` row), not from guest storage. Email/password and Google OAuth are the supported sign-in paths. Magic-link lives on an unmerged branch and is not in this tree.

**Why.** Subscriptions, Stripe, Vidya (JWT to the proxy), RLS, and account deletion only make sense for real users. Guest mode made it easy to lose work and impossible to bill or counsel securely.

**Consequences.** Some landing/auth screens still show “Continue as Guest.” That path is leftover, not supported. Sync still caches into the storage adapter after auth for offline-ish reads.

**Evidence:** `src/components/auth/ProtectedRoute.jsx`, `src/contexts/AuthContext.jsx`

---

## ADR-003 — Vidya never sees the database; PathWiz assembles context

**Status:** Accepted

**Context.** Vid (UI persona) is backed by Vidya (model API). If Vidya queried Supabase, the AI vendor would need school/PII access and the prompt would drift from product state.

**Decision.** `ContextAssemblerService` loads profile, list, assessments, and related rows inside PathWiz. `CounselorService` sends an assembled `clientContext` with `subject: 'COUNSELING'` and `variant: 'COLLEGE_US'`. Vidya is a stateless engine.

**Why.** One place owns FERPA-sensitive reads, prompt inputs stay reviewable, and the AI backend can be swapped without a schema grant.

**Consequences.** Context payload size and freshness are our problem. Incomplete assembly shows up as shallow counseling, not as a Vidya bug.

**Evidence:** `src/services/counselor/ContextAssemblerService.ts`, `src/services/counselor/CounselorService.ts`

---

## ADR-004 — All Vidya traffic goes through a versioned Edge Function proxy

**Status:** Accepted

**Context.** Putting a Vidya API key in the Vite bundle would leak it to every client.

**Decision.** Browser code uses `VidyaProxyClient` (`src/services/vidyaProxy.ts`). It sends the user JWT to `supabase.functions.invoke('vidya-proxy')` with `VIDYA_PROXY_CONTRACT_VERSION = '2026-03-02'`. The Deno function holds the secret, enforces CORS (localhost, mypathwiz.com, pathwise-app.netlify.app), and talks to Vidya. Essay coaching (`VidyaService`) uses the same proxy.

**Why.** Key rotation, auth, and contract evolution stay server-side. Client and function must agree on the envelope version or fail closed.

**Consequences.** Local AI work needs the function deployed (or a mock). A contract bump requires shipping frontend and function together. Kill switches are env flags: `VITE_VID_V2_ENABLED`, `VITE_VID_PROMPT_VERSION`.

**Evidence:** `src/services/vidyaProxy.ts`, `supabase/functions/vidya-proxy/index.ts`, `src/services/essays/vidya/VidyaService.ts`

---

## ADR-005 — Intelligence adapters are NoOp behind a circuit breaker

**Status:** Accepted (incremental)

**Context.** Retrieval (pgvector) and essay-quality tools (e.g. LanguageTool) should improve counseling without becoming runtime dependencies.

**Decision.** `RetrievalAdapter` and `EssayQualityAdapter` exist as typed ports and currently no-op. Calls go through `CircuitBreaker` (`src/lib/circuitBreaker.ts`): 3 consecutive failures open the circuit, a 60s probe tries recovery, and the product falls back to the no-adapter path.

**Why.** Ship the seam now. Optional “leverage” tools must not take down counselor or essay flows.

**Consequences.** Adapter tests and synthetic harness exist before the real backends. Enabling an adapter is a wiring change plus breaker health checks, not a rewrite of CounselorService.

**Evidence:** `src/services/intelligence/adapters/`, `src/lib/circuitBreaker.ts`

---

## ADR-006 — Dual matching scores (traditional 6D + Enhanced V2)

**Status:** Accepted

**Context.** The original matcher is a 6-dimension 0–100 score used across UI and classification-adjacent displays. Newer College Scorecard fields enable better financial/program/outcomes/diversity scoring, but swapping the only number would break saved explanations and tests.

**Decision.** Keep traditional scoring as the primary 0–100 total:

| Dimension | Cap |
|-----------|-----|
| Academic | 30 |
| Financial | 25 |
| Program | 20 |
| Campus | 15 |
| Outcomes | 10 |
| Activity | 10 |

Sum is multiplied by `school.dataQualityScore` and capped at 100. `calculateEnhancedMatchWithV2()` also returns Enhanced V2 (Program 20 / Financial 20 / Outcomes 10 / Diversity 10, 0–60 → letter grade). Callers that need both use the combined API.

**Why.** Backward compatible UI + a richer score for recommendations without a flag-day migration.

**Consequences.** Two numbers exist for the same school. Docs that say “5 dimensions” or “4D only” are wrong. Classification (reach/match/safety) remains a **separate** admission-probability system.

**Evidence:** `src/services/matching/MatchingService.ts`, `src/services/matching/EnhancedMatchingService.ts`, `src/services/classification/classifySchool.ts`

---

## ADR-007 — Cross-referenced recommendations are the product moat

**Status:** Accepted

**Context.** Naviance, Scoir, CollegeVine, and scholarship apps each optimize one slice (list, school fit, or awards). Students need “this school plus these awards → this net cost.”

**Decision.** A dedicated engine (`src/services/recommendations/crossReferencedRecommendationEngine.ts`) combines school match, scholarship match, and portfolio gaps into one recommendation object. Matching, classification, and scholarship services stay independently testable.

**Why.** The unified recommendation is the differentiator; keeping engines separate keeps scoring honest.

**Consequences.** Recommendation quality is gated by scholarship catalog coverage and list-balance rules, not only by school fit.

---

## ADR-008 — Supabase is the school catalog; bundled data is a 10-school fallback

**Status:** Accepted

**Context.** A full college database does not belong in the JS bundle. Early builds shipped a starter `schoolDatabase.ts`.

**Decision.** `SchoolService` reads Supabase `schools` (paged). The in-repo JSON/TS database is a tiny fallback (~10 schools). `VITE_USE_LOCAL_SCHOOLS=true` forces it for offline/dev.

**Why.** Catalog updates without a frontend release; bundle stays small.

**Consequences.** A missing or empty `schools` table looks like a product with almost no colleges. Marketing copy that says “2000+” is a pricing-string claim, not a query this README will repeat as fact.

**Evidence:** `src/services/schools/SchoolService.ts`, `src/data/schools/schoolDatabase.ts`

---

## ADR-009 — Platform storage adapter instead of rewriting every `localStorage` call

**Status:** Accepted

**Context.** Capacitor webviews do not give durable `localStorage` the way a browser does. Compliance keys (age, consent) must survive restarts on iOS/Android.

**Decision.** `src/lib/storage.ts` exposes `storageAdapter` / `sessionAdapter`. Web delegates to `localStorage` / `sessionStorage`. Native uses `@capacitor/preferences` with a hydrated in-memory cache so existing sync APIs keep working. Native app waits to hydrate before mounting React (`src/main.jsx`). Selected session keys are persisted with a `session_` prefix.

**Why.** One seam instead of hundreds of platform checks.

**Consequences.** Hydration order matters. Tests that mock `localStorage` can miss native behavior. Legacy `src/utils/storage.js` still exists for older helpers.

**Evidence:** `src/lib/storage.ts`, `capacitor.config.ts`

---

## ADR-010 — Stripe on the web; no native IAP

**Status:** Accepted

**Context.** App Store / Play billing rules make dual Stripe + IAP expensive and easy to get rejected. Feature gates already live in `public.users` subscription columns.

**Decision.** `stripeService.ts` calls Edge Functions `create-checkout-session` and `create-portal-session`. Web opens Stripe Checkout. Native `UpgradeModal` / pricing UI tell the user to subscribe at mypathwiz.com. Entitlement is the same Supabase row either way. Dev-only `VITE_DEV_BYPASS_GATES` unlocks gates in `npm run dev` and is stripped from production builds.

**Why.** One billing system, one webhook (`stripe-webhook`), store-policy safety.

**Consequences.** Native conversion depends on a browser hop. Price IDs come from env (`VITE_STRIPE_PRICE_MONTHLY`, `VITE_STRIPE_PRICE_ANNUAL`).

**Evidence:** `src/config/pricing.ts`, `src/hooks/useFeatureGate.ts`, `src/components/UpgradeModal.tsx`, `src/services/stripeService.ts`

---

## ADR-011 — Build-time market flag (US default, India as a deploy context)

**Status:** Accepted

**Context.** India-to-US applicants need visa/TOEFL/parent/counselor surfaces without forking the app.

**Decision.** `VITE_MARKET` is read at build time (`src/config/market.ts`). Default `us`. Netlify context `india-staging` sets `VITE_MARKET=india`. India modules live under `src/services/india/` and dedicated pages; they are not a second codebase.

**Why.** Shared matching and auth; market-specific UX without runtime geo-guessing.

**Consequences.** A US production build cannot flip to India without a rebuild. Counselor variant is still `COLLEGE_US` (US-college applications) even for India-market students.

**Evidence:** `src/config/market.ts`, `netlify.toml`

---

## ADR-012 — Payments and AI secrets stay in Edge Functions; frontend uses the anon key + user JWT

**Status:** Accepted

**Context.** Vite env vars prefixed `VITE_` are public. Stripe secret keys and Vidya keys cannot live there.

**Decision.** The browser uses the Supabase anon key plus the user access token. Privileged work (checkout, webhooks, account deletion, Vidya) runs in Edge Functions with service secrets. RLS protects user-owned tables.

**Why.** Standard Supabase SPA security model.

**Consequences.** Never put service-role keys in the client. Some older services used raw `fetch` + anon key to avoid `getSession()` hangs; new code should prefer the authenticated client unless that hang is still reproduced.

---

## ADR-013 — Production JS is obfuscated

**Status:** Accepted

**Context.** Fit-scoring and recommendation logic is core IP and ships to the browser.

**Decision.** `vite-plugin-bundle-obfuscator` runs on production builds only.

**Why.** Raises the cost of casual copying. It is not encryption and does not replace RLS or the Vidya proxy.

**Consequences.** Harder production debugging; source maps policy matters. Bundle size claims from old READMEs are not trusted.

---

## ADR-014 — Mixed JS/TS is tolerated; new domain logic is TypeScript

**Status:** Accepted (pragmatic)

**Context.** The app started in JSX. Matching, counselor contracts, pricing, and adapters are TS.

**Decision.** Do not pause product work for a big-bang conversion. New services and contracts are TypeScript. Pages/contexts may remain `.jsx` until touched.

**Why.** Conversion risk is high; typed boundaries (matching, Vidya contract, pricing) are where bugs are expensive.

---

## ADR-015 — Synthetic scenario tests sit beside unit and Playwright tests

**Status:** Accepted

**Context.** Unit tests miss multi-step counselor/essay/onboarding paths. Full E2E is slow and brittle.

**Decision.** `tests/synthetic/` plus `src/services/intelligence/` run via `npm run test:synthetic`. Playwright covers browser E2E. Vitest remains the default `npm test`.

**Why.** Replay 90+ named scenarios without a browser when iterating on counselor contracts.

**Consequences.** Three ways to “run tests.” Root-level reports that claim “3085 tests passing” or “80% coverage” are outdated; there is no `test:coverage` script.

---

## Decisions explicitly rejected (or not shipped)

| Idea | Status |
|------|--------|
| Guest-first full product | Replaced by ADR-002 |
| Vidya API key in the client | Rejected (ADR-004) |
| In-app purchase on iOS/Android | Rejected for now (ADR-010) |
| Magic-link as primary auth | Not on this branch |
| GitHub Pages as production host | Not used; Netlify + mypathwiz.com |
| pgvector retrieval in the request path today | Port exists (ADR-005), implementation is NoOp |

---

## How to add an ADR

Append `ADR-NNN` to this file when you change a boundary (auth, AI, billing, matching, mobile storage, market). Record the code paths that enforce it. Do not update `PRODUCT_ARCHITECTURE.md` in isolation — it already disagrees with this document on guest mode and scoring.
