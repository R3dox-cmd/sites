# AERIS

A production-grade demo storefront for a fictional aerial-imaging brand, with a
protected order-operations dashboard. The visual system is derived from the
archived [apple.com](design-refs/apple.com.DESIGN.md) and
[dji.com](design-refs/dji.com.DESIGN.md) specifications; the full mapping lives
in [DESIGN.md](DESIGN.md).

No frameworks, no build step, no external runtime requests. The server is Node's
built-in `http` module and SQLite (`node:sqlite`); the client is HTML, CSS, and
vanilla ES modules.

---

## Quick start

Requirements: **Node.js 22.13 or newer** (for unflagged `node:sqlite`). Node 26
is what this project was built and tested on.

```bash
cd sites/aeris
npm start
```

Open **http://127.0.0.1:4173/**.

The dashboard is at **http://127.0.0.1:4173/admin**. With no configuration the
demo password is:

```
aeris-admin
```

The database and session secret are created automatically in `data/` on first
boot. Set `ADMIN_PASSWORD` to replace the demo password:

```powershell
$env:ADMIN_PASSWORD = "your-password"; npm start
```

```bash
ADMIN_PASSWORD=your-password npm start
```

---

## What is included

**Storefront**

- Sticky glass navigation with search, mobile menu, and a live bag count.
- Full-bleed monochrome hero, trust band, and a six-product collection.
- Product cards with colour swatches, variant chips, live price updates, and
  quick-view dialogs.
- Slide-over bag with quantity steppers, removal, free-express progress, and
  persistent `localStorage` state.
- Validated checkout dialog (name, email, phone, address, destination, delivery
  method, notes) with server-side revalidation and idempotent submission.
- Editorial feature sections, comparison table, reviews, FAQ, and a complete
  footer. Responsive from 320 px upward.

**Order dashboard**

- Password-protected `/admin` with a signed, HttpOnly session cookie.
- Live order table over Server-Sent Events: new orders appear without a refresh,
  and status changes broadcast to every open dashboard.
- Search (order, customer, contact, city, product) and status filters with
  counts.
- Per-order detail drawer: customer, shipping address, delivery, itemized
  breakdown, totals, notes, and an event timeline.
- Pending → Confirmed → Shipped transitions persisted to SQLite.
- Summary stats for volume, pipeline, and gross demo value.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the production server on `127.0.0.1:4173` |
| `npm run dev` | Start with Node's file watcher |
| `npm test` | Run the integration suite (23 tests, isolated temp database) |
| `npm run seed` | Add seven realistic demo orders (server must be running) |

`npm run seed` uses the public checkout API and the admin API, so it exercises
the same validation and pricing pipeline as a customer. It refuses to run when
orders already exist; delete `data/aeris.db` to start over.

---

## Configuration

Environment variables, all optional:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4173` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address; use `0.0.0.0` to expose on a LAN |
| `ADMIN_PASSWORD` | `aeris-admin` | Dashboard password; disables demo mode when set |
| `SESSION_SECRET` | generated | HMAC key for session cookies; otherwise persisted in `data/session-secret` |
| `AERIS_DATA_DIR` | `./data` | Directory for the database and secret |
| `AERIS_DB_PATH` | `<data>/aeris.db` | Explicit SQLite file path |
| `TRUST_PROXY` | off | Set to `1` behind a trusted reverse proxy for secure cookies |
| `APP_ORIGIN` | request host | Expected browser origin for cross-origin write checks |
| `NODE_ENV` | development | `production` enables production logging conventions |

The server prints the storefront URL, dashboard URL, data path, and demo
password (only when `ADMIN_PASSWORD` is unset) on boot.

---

## Project structure

```
sites/aeris/
├─ server/
│  ├─ index.js        boot + graceful shutdown
│  ├─ app.js          routing, static serving, API handlers, SSE
│  ├─ config.js       environment configuration
│  ├─ db.js           schema, order store, events, idempotency
│  ├─ auth.js         scrypt verification, signed sessions, rate limiter
│  ├─ validation.js   server-side checkout validation + price resolution
│  ├─ http.js         JSON helpers, cookies, security headers, body limits
│  └─ events.js       SSE subscriber hub with heartbeats
├─ public/
│  ├─ index.html             storefront
│  ├─ admin.html             protected dashboard
│  ├─ admin-login.html       sign-in
│  ├─ 404.html               not-found page
│  └─ assets/
│     ├─ css/tokens.css      design tokens, reset, typography
│     ├─ css/store.css       storefront components
│     ├─ css/admin.css       dashboard and sign-in
│     ├─ js/catalog.js       shared catalogue + pricing (server imports it too)
│     ├─ js/countries.js     shipping destinations
│     ├─ js/app.js           storefront controller
│     ├─ js/admin.js         dashboard controller
│     ├─ js/admin-login.js   sign-in controller
│     ├─ fonts/              self-hosted Inter variable font
│     └─ img/                monochrome photography + favicon
├─ scripts/seed.js     demo order generator
├─ tests/aeris.test.js integration suite
├─ design-refs/        archived design specifications
├─ DESIGN.md           design-system contract
└─ data/               SQLite database + session secret (gitignored)
```

`public/assets/js/catalog.js` is the single source of truth for products,
variants, prices, and shipping rules. The browser uses it to render, and
`server/validation.js` imports the same module to recompute every total. Client
prices are never trusted.

---

## API

All JSON. Admin routes require the `aeris_session` cookie.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health |
| `POST` | `/api/orders` | Place an order; optional `Idempotency-Key` header |
| `GET` | `/api/admin/session` | Session state and demo mode |
| `POST` | `/api/admin/login` | `{ "password": "…" }` → signed cookie |
| `POST` | `/api/admin/logout` | Clear the session cookie |
| `GET` | `/api/admin/orders` | All orders, newest first |
| `GET` | `/api/admin/orders/:id` | One order plus its event timeline |
| `PATCH` | `/api/admin/orders/:id/status` | `{ "status": "confirmed" }` |
| `GET` | `/api/admin/stream` | SSE: `ready`, `order.created`, `order.updated`, `session-expired` |

`POST /api/orders` returns **201** with the created order, **200** with
`replayed: true` when an idempotency key is repeated, **422** with
`fields` for validation failures, or **429** when rate limited. Orders begin in
`pending` and can only move to `confirmed` or `shipped`.

Shipping: standard is free; express is **$25**, free on orders over **$500**.

---

## Data and persistence

SQLite lives at `data/aeris.db` and survives restarts. WAL mode, foreign keys,
and a busy timeout are enabled. Orders and status events are written in a single
transaction; the `order_events` table powers the dashboard timeline.

The schema contains:

- `orders` — customer, address, delivery, totals, JSON line items, status, and a
  unique idempotency key.
- `order_events` — `created` and `status_changed` records.

To reset the demo, stop the server and delete `data/aeris.db`.
`data/session-secret` is generated on first boot and can also be deleted to
invalidate all sessions.

---

## Security

- Passwords are verified with `scrypt` and `crypto.timingSafeEqual`.
- Sessions are HMAC-SHA256 signed, HttpOnly, SameSite=Lax, `Secure` behind TLS,
  and expire after 12 hours.
- Login is limited to 8 attempts per 10 minutes per client; checkout to 30 per
  10 minutes.
- Cross-origin write requests are rejected against the request host or
  `APP_ORIGIN`.
- All SQL is parameterised. Prices and item availability are recomputed on the
  server from the shared catalogue.
- Strict CSP (`script-src 'self'; style-src 'self'`), `X-Frame-Options: DENY`,
  `nosniff`, a referrer policy, and a permissions policy are sent on every
  response. There are no inline scripts or styles.
- Request bodies are size-limited and JSON-parsed defensively. Static file
  resolution rejects traversal outside `public/`.

This is a demo: there is **no payment integration**, no email delivery, and no
tax calculation. Orders are illustrative and nothing is charged or shipped.

---

## Testing

```bash
npm test
```

The suite starts an isolated app instance against a temporary SQLite file and
covers:

- health, static delivery, hardened headers, and path traversal
- field-level checkout validation and unsupported variants
- server-side price recomputation and free-express thresholds
- idempotency replay and cross-origin rejection
- unauthenticated admin access and tampered cookies
- login, session lifetime behaviour, and logout
- order listing, detail timelines, and persisted status transitions
- authenticated dashboard shell delivery
- SSE broadcast of new and updated orders
- rate-limiter boundaries and custom 404 handling

---

## Demo notes

- Product photography is licensed stock (Pexels), converted to monochrome. Inter
  is licensed under the SIL Open Font License.
- The checkout stores shipping details locally in SQLite; they are not sent
  anywhere else.
- Reviews, ratings, prices, and product specifications are fictional.
- The dashboard password is printed on boot only in demo mode. Set
  `ADMIN_PASSWORD` for anything beyond local use.
