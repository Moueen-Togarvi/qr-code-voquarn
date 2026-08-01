# Voquarn — Phase 1 + Phase 2

QR platform: static + dynamic codes, branded design, dashboard, the dynamic
redirect service (Phase 1), and a full analytics dashboard built on top of the
scan data Phase 1 was already logging (Phase 2).

**Stack:** SvelteKit (Node adapter) · Neon PostgreSQL · Drizzle ORM · Tailwind CSS v4 · Zod · Chart.js

Authentication and billing are deliberately **not** in either phase — see
[Deviations](#deviations-from-the-build-plan).

---

## Setup

```bash
npm install
cp .env.example .env       # then fill in the two required values
npm run db:migrate         # applies drizzle/0000_init.sql and 0001_*.sql to Neon
npm run dev
```

If `drizzle-kit migrate` can't reach Neon (some networks block its WebSocket
transport), `python3 scripts/migrate-http.py` applies the same migrations over
plain HTTPS instead — same statements, same `__drizzle_migrations`
bookkeeping.

If you have historical scan rows from before Phase 2 shipped, backfill their
device/OS/browser (derivable from the `user_agent` Phase 1 already stored) with:

```bash
node --env-file=.env --experimental-strip-types scripts/backfill-scan-enrichment.mjs
```

Idempotent — safe to re-run, only touches rows that are actually missing the data.

### Environment

| Variable              | Required | Purpose                                                                 |
| --------------------- | -------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`        | yes      | Neon pooled connection string. **Use an EU region** for G3 data residency. |
| `IP_HASH_SECRET`      | yes      | Pepper for scan-IP pseudonymisation. Without it, scans log with a null hash. |
| `PUBLIC_SHORT_DOMAIN` | no       | Short-link domain shown in the UI. Defaults to the request origin.        |

Generate the secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Rotating `IP_HASH_SECRET` invalidates correlation with previously logged
> scans. That is by design, and it is safe — no analytics feature depends on
> cross-day correlation.

### Commands

| Command              | Does                                              |
| -------------------- | ------------------------------------------------- |
| `npm run dev`        | Dev server                                        |
| `npm run build`      | Production build (`node build` to run)            |
| `npm run check`      | Type-check `.ts` and `.svelte`                    |
| `npm test`           | Unit + integration tests (real Postgres via PGlite) |
| `npm run db:generate`| Regenerate migrations after a schema change       |
| `npm run db:migrate` | Apply migrations (or `python3 scripts/migrate-http.py` — see above) |

---

## How it fits together

```
Scan  →  /[slug]  →  indexed lookup  →  302  →  destination
                          │
                          └─ fire-and-forget scan log (hashed IP)
```

| Area                | Where                                                   |
| ------------------- | ------------------------------------------------------- |
| Schema              | `src/lib/server/db/schema.ts`                           |
| Redirect service    | `src/routes/[slug]/+server.ts`                          |
| Ownership + writes  | `src/lib/server/qr/service.ts`                          |
| Validation          | `src/lib/validation/qr.ts`                              |
| Payload encoding    | `src/lib/qr/payload.ts`, `src/lib/qr/encode.ts`         |
| Privacy / G3        | `src/lib/privacy/core.ts`, `src/lib/server/privacy.ts`  |
| i18n + RTL          | `src/lib/i18n/`, `src/hooks.server.ts`                  |

### Rendering split

`qr-code-styling` requires a DOM and a canvas, so it cannot run on the server.

- **Server** (`src/lib/server/qr/generate.ts`) — colour + error correction.
  Powers dashboard thumbnails and the no-JavaScript export at
  `/qr/[id]/download`.
- **Browser** (`src/lib/qr/render.client.ts`) — the full branded render: dot
  shapes, corner styles, centre logo. Powers the live preview and the branded
  download.

Both call `codeData()`, so a downloaded code can never encode something
different from what the user previewed.

---

## The gaps this phase addresses

| Gap | Status in Phase 1 | Enforced by |
| --- | ----------------- | ----------- |
| **G1** Permanent codes | **Complete** | `is_active` only ever written by an explicit owner action; soft delete keeps the unique slug index so a slug is never recycled |
| **G3** Privacy / GDPR | **Foundation complete** | HMAC + daily rotation on scan IPs; nullable country; EU-region Neon |
| **G5** Multilingual / RTL | **Foundation complete** | Per-request locale + `dir`; logical CSS properties throughout; `en`/`ur`/`ar` scaffold |
| **G2** SMB pricing | Architectural | No per-code counters, quotas or plan columns anywhere in the schema |
| **G4** No lock-in | Architectural | No billing coupling; nothing can deactivate a code as a side effect |
| **G6** All-in-one | Architectural | Modular `$lib/qr` core; new surfaces attach without touching the redirect path |

---

## Deviations from the build plan

Each of these is a deliberate change, made because implementing the plan
literally would have produced a defect.

**1. No auth pages.** §6.F listed Signup / Login / Verify / Settings
(email, password), which contradicts §6's own header, §3 (no auth library), §7
(auth routes deferred) and §10 (Auth Phase). Dropped; they belong to the Auth
Phase.

**2. Anonymous ownership tokens.** §6.E specified an open dashboard with no
auth. That would let any visitor edit any dynamic code's destination — a
stranger could repoint a campaign printed on ten thousand flyers, which is
exactly the failure the product exists to prevent. Each browser now gets an
opaque `owner_token` cookie (issued only on first create, so marketing traffic
is never tagged). It is not a login and carries no identity; the Auth Phase
claims rows by token and backfills `user_id`.

**3. Soft delete instead of delete.** §6.E listed Delete, which contradicts G1.
Deleting a row would free the slug for reuse, and a reused slug means a printed
code could one day resolve to a stranger's destination. Rows are marked
`deleted_at`; the unique index keeps the slug burned forever.

**4. Salted, rotating IP hash.** §5 said "hashed IP". A bare hash of an IPv4
address is not anonymisation — the whole 2^32 space builds into a rainbow table
in seconds, so under GDPR it is still personal data. Now HMAC-SHA256 with a
server-side pepper plus daily key rotation.

**5. Server/browser render split.** §3 listed `qr-code-styling` as core, but it
needs DOM + canvas. See [Rendering split](#rendering-split).

**6. Structured `static_content`.** §5 implied a single payload blob. WiFi
credentials and vCards are structured records — storing the pre-encoded string
would make them uneditable. Persisted as typed jsonb, encoded at render time.

**7. Logo as a capped data URI.** §6.C specified logo upload, but Phase 1 has no
object storage. Logos are stored inline in `design_config`, capped at 100 KB.
When a blob store arrives, `logo` becomes a URL and nothing else changes.

**8. Reserved slugs + rate limiting.** Slugs resolve at the site root, so route
names are reserved to stop a customer's flyer from taking over `/pricing`.
Creation is unauthenticated, so it is rate-limited per client address
(in-process; move to Redis when there is more than one node).

**9. In-repo i18n instead of Paraglide.** §3 offered Paraglide *or* svelte-i18n.
Phase 1 needs the *structure* — no hardcoded strings, per-request locale, RTL
layout — not a compiler toolchain. `$lib/i18n` is a typed dictionary with
English as the source of truth and fallback. Swapping in Paraglide later touches
that module and the locale files, not the pages.

**Also added, not in the plan:** open-redirect protection on dynamic
destinations (http/https allowlist, no embedded credentials), a contrast check
that warns before a user prints an unscannable code, and automatic High error
correction whenever a logo is present.

---

## Testing

```bash
npm test
```

107 tests. The service and redirect suites run against a real Postgres
in-process (PGlite) using the generated migrations verbatim, because the
guarantees under test — slug uniqueness, ownership scoping, soft-delete
semantics, and (Phase 2) that no query can ever cross an owner boundary — are
enforced by SQL, and a mock would prove nothing.

The Phase 2 analytics service was additionally verified directly against the
real Neon project: seeded disposable scan data, called the actual service
functions, confirmed every number (totals, geo/device/OS/browser breakdowns,
time-series bucketing, CSV export, cross-owner isolation) matched exactly,
then deleted the test data. Real user data was never touched — only read back
once, read-only, to confirm the enrichment backfill applied correctly.

---

## Phase 2 — Analytics

Turns the scan data Phase 1 was already collecting silently into a visual
dashboard: totals, a time-series chart, geographic/device/OS/browser
breakdowns, a detail page per code, and CSV export. Still no auth, still no
billing — the analytics dashboard is scoped by the same anonymous
`owner_token` as everything else in Phase 1.

### Enrichment

Phase 1 logged `user_agent` and a coarse `country` (from edge platform headers
only). Phase 2 adds:

- **`device_type` / `os` / `browser`** — parsed from `user_agent` at scan time
  (`ua-parser-js`). Fully derivable from data already stored, so
  `scripts/backfill-scan-enrichment.mjs` can retroactively fill these in for
  scans logged before Phase 2 shipped.
- **`country`, everywhere** — Phase 1's edge-header country is `null` on
  anything that isn't Vercel/Cloudflare (local dev, Railway, plain Node). An
  offline GeoIP database (`geoip-lite`, no network call) now fills the gap.
  Same G3 boundary as before: only `.country` is ever read from the lookup —
  city and coordinates are left on the table — and the raw IP is discarded
  immediately after, never written anywhere.
- **`referrer`** — the `Referer` header, when present.

```
Scan  →  /[slug]  →  parse UA + GeoIP lookup (in memory)  →  redirect
                          │
                          └─ insert: hash(IP), device_type, os, browser, country, referrer
                             (raw IP never written)
```

### Architecture

| Area                  | Where                                          |
| ---------------------- | ----------------------------------------------- |
| Enrichment             | `src/lib/analytics/ua.ts`, `src/lib/server/geo.ts` |
| Date range / bucketing | `src/lib/analytics/range.ts` (pure, UTC-based)   |
| Query layer            | `src/lib/server/analytics/service.ts` — every function takes `ownerToken` and joins through `qr_codes`; this is the entire security boundary |
| API                    | `src/routes/api/analytics/{summary,timeseries,export}` |
| Dashboard              | `src/routes/(app)/analytics/` and `/analytics/[codeId]/` |
| Charts                 | `src/lib/components/analytics/` — Chart.js, client-only (same DOM-only constraint as `qr-code-styling` in Phase 1) |

Aggregation is direct SQL `GROUP BY` (no rollup table) per the plan's own
"optimise later if needed" — there's no traffic yet to justify one.

### Gaps this phase advances

| Gap | Contribution |
| --- | --- |
| **G3** Privacy/GDPR | Country-level only, ever (never city); GeoIP lookups never leave the process; export excludes `ip_hash` entirely — it has no analytical value and would just look like tracking data |
| **G6** All-in-one | Analytics is normally an enterprise-tier feature elsewhere; here it's free, from day one |
| **G5** RTL/i18n | Numbers/dates/percentages via `Intl`, country names via `Intl.DisplayNames` (localised, zero extra dependency), full RTL layout |

### Deviations from the Phase 2 plan

**1. "Unique-ish scans" sums per-day distinct hashes, not a range-wide dedup.**
`ip_hash` rotates daily (a Phase 1 G3 decision) specifically so a visitor isn't
correlatable across days. Naively counting `DISTINCT ip_hash` over a 30-day
range would silently undercount by conflating that rotation with real
dedup — the same visitor scanning on two different days already produces two
different hashes. Instead this sums *daily* distinct counts, which stays
internally consistent with the rotation at the cost of counting a returning
visitor once per day they show up. Labelled as an estimate in the UI, with a
tooltip explaining why — the plan's own wording already calls it "unique-ish".

**2. No choropleth map.** The plan offered "choropleth ya ranked list". A world
map means topojson data, a projection library, and real SVG-performance
work for a feature the plan itself made optional between two options — a
ranked bar chart delivers the actually-requested "top countries by scan
count" without that risk.

**3. "PDF export" is the browser's own print dialog**, not generated PDFs.
`window.print()` plus `print:hidden` on chrome/controls (Tailwind's print
variant — no custom CSS needed) lets a user "Save as PDF" natively. Generating
PDFs server-side would mean a new rendering dependency for a feature the
browser already does correctly for free.

**4. No destination-change-history overlay** on the per-code timeline
("kab edit hui, scans par asar"). The plan's own schema section (§4) didn't
provision a table for it, and Phase 1 has no edit-history table — adding one
now would be scope beyond what §4 specified. A real, small addition later, not
a silent drop.

**5. Custom date-range picker UI wasn't built**, though the backend fully
supports it (`resolveRange('custom', from, to)` is tested and correct). Only
the three presets (7/30/90 days) are exposed in the range picker component;
wiring up `<input type="date">` controls is a small follow-up, not a design
question.

**6. Multi-code overlay comparison on the time-series chart** — the plan
marked this "optional" itself; skipped for this pass.

**Also added, not in the plan:** a hard cap (`MAX_RANGE_DAYS`, `MAX_BUCKETS`)
so no date-range or granularity combination — however a client phrases the
request — can produce an unbounded query, satisfying "date-range queries
hamesha bounded" defensively rather than just by UI convention.

---

## Known issue (pre-existing, not introduced by either phase)

`npm audit` flags `drizzle-orm < 0.45.2` for a high-severity SQL-identifier
escaping issue. Not applicable here — every query in this codebase goes
through Drizzle's query builder or parameterised `sql` templates; nothing
passes a dynamic/user-controlled value into `sql.identifier()` or `sql.raw()`
(the one `sql.raw()` use, in the analytics time-bucket query, inlines a
literal chosen from a 4-value internal lookup table, never user input). Fixing
it means a breaking-change ORM upgrade — worth doing, but as its own reviewed
change, not bundled into a feature phase.

---

## Not in this phase

Authentication · billing · landing page builder · teams · bulk CSV import ·
public API · custom domains · full Urdu/Arabic rollout · rollup/pre-aggregated
tables · real PDF generation · a geographic choropleth map · multi-code
time-series comparison · destination-edit history.

The schema and module boundaries already account for the ones likely to
matter next — none of it requires rebuilding what exists today.
