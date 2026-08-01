# Voquarn — Phase 1

QR platform: static + dynamic codes, branded design, dashboard, and the dynamic
redirect service. Built to the Phase 1 build plan.

**Stack:** SvelteKit (Node adapter) · Neon PostgreSQL · Drizzle ORM · Tailwind CSS v4 · Zod

Authentication and billing are deliberately **not** in this phase — see
[Deviations](#deviations-from-the-build-plan).

---

## Setup

```bash
npm install
cp .env.example .env       # then fill in the two required values
npm run db:migrate         # applies drizzle/0000_init.sql to Neon
npm run dev
```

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
| `npm run db:migrate` | Apply migrations                                  |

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

58 tests. The service and redirect suites run against a real Postgres in-process
(PGlite) using the generated migration verbatim, because the guarantees under
test — slug uniqueness, ownership scoping, soft-delete semantics — are enforced
by SQL, and a mock would prove nothing.

---

## Not in this phase

Authentication · billing · the full analytics dashboard · landing page builder ·
teams · bulk CSV import · public API · custom domains · full Urdu/Arabic
rollout.

The schema and module boundaries already account for all of them. `qr_scans` is
logging from day one specifically so the analytics phase has history to work
with.
