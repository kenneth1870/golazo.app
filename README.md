# ⚽ Golazo.app

> **Live football scores** — club leagues and World Cup, real-time updates, English & Spanish

Deployed at **[golazo.app](https://golazo.app)**

![Ruby](https://img.shields.io/badge/Ruby-3.3.8-CC342D?style=flat-square&logo=ruby)
![Rails](https://img.shields.io/badge/Rails-8.1-CC0000?style=flat-square&logo=rubyonrails)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?style=flat-square&logo=postgresql)

---

## Overview

Golazo is a live football scores app built as a Rails API + React SPA. It surfaces today's fixtures, live minute/score updates, league standings, match detail, news, and (in WC mode) bracket and group-stage views.

### App focus modes

Controlled by `APP_FOCUS` (default: `clubs`):

| Mode | `APP_FOCUS` | Behaviour |
|---|---|---|
| **Clubs-primary** | `clubs` | Home and nav centre on club football. Featured leagues: Premier League, La Liga, Bundesliga, Serie A, Ligue 1, UCL, MLS, **Liga Tica**, **Liga MX**. FIFA World Cup 2026 is kept as an **archived** section. |
| **WC-primary** | `wc` | World Cup 2026 is the main surface — groups, knockout bracket, venues, national teams. |
| **Both** | `both` | Club leagues and WC active together. |

The frontend reads focus flags from `GET /api/v1/config` (`clubs_primary`, `wc_paused`, etc.).

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Ruby on Rails 8.1 (API mode) |
| Frontend | React 19 + Vite (`vite_rails`) |
| Real-time | ActionCable (Solid Cable over Postgres) |
| Database | PostgreSQL 17 |
| Jobs / cache / cable | Solid Queue, Solid Cache, Solid Cable (no Redis) |
| i18n | English + Spanish (`react-i18next`) |
| Auth | JWT + bcrypt |
| Push | Web Push / VAPID (optional; `PUSH_NOTIFICATIONS=enabled`) |
| Data | API-Football (api-sports.io) v3 — free ~100 req/day supported |
| Deployment | Docker → Render.com free tier (Thruster + Puma) |

---

## Features

- **Live scores** — polling on match days + ActionCable push for score/status changes
- **Today / Fixtures / Results** — date strip filtered by client timezone (`?tz=America/Costa_Rica`)
- **League hub** — per-competition fixtures, standings, and team pages (`/api/v1/competitions/:code/fixtures`)
- **Match detail** — line-ups, stats, H2H, AI post-match summaries
- **Favorites & search** — follow teams/leagues; club team pages under `/leagues/:code/teams/:slug`
- **News feed** — league-aware football news
- **PWA** — installable, service worker, offline fallback
- **WC mode** — group stage, knockout bracket, venues, predictions, push notifications

---

## Architecture

### Request flow

```
Browser → Service Worker (network-first /api/*)
       → Rails API (JSON)
           ├── LiveScoresClient → API-Football v3
           ├── Solid Cache (fixtures, standings, photos)
           └── ActionCable → browser (live score push)
```

### Key API surfaces

- **`GET /api/v1/today`** — merges API fixtures for the requested local date. In clubs mode, pulls featured league fixtures; in WC mode, overlays DB scores onto API data for live matches. Accepts `?date=` and `?tz=` (IANA timezone).
- **`GET /api/v1/competitions/:code/fixtures`** — league-scoped fixtures and results.
- **`GET /api/v1/config`** — app focus, featured clubs, push flags for the frontend.

### LATAM kickoff normalization

API-Football often stacks Liga Tica and Liga MX **jornadas on Sunday at 20:00 UTC** when real kickoffs are not yet published. `ApiMatchNormalizer#adjusted_kickoff` shifts those **UTC placeholders** back three days (→ Thursday). Fixtures with real local timestamps (e.g. `-06:00`) keep their API dates. Placeholder times are flagged as TBC.

### Background jobs

Solid Queue runs inside Puma (`config/recurring.yml` in production). Key jobs: `SyncLiveScoresJob` (live polling + ActionCable broadcast), `SyncStandingsJob`, `SyncTodayMatchesJob`. WC-specific sync jobs are skipped when `APP_FOCUS=clubs`.

---

## Setup

### Requirements

- Ruby **3.3.8** (`.ruby-version`)
- Node **22.x**
- PostgreSQL **17+**

### Environment variables

```bash
# Required
DATABASE_URL=postgres://...
RAILS_MASTER_KEY=...                  # decrypts credentials.yml.enc
APISPORTS_KEY=...                     # api-sports.io key (FOOTBALL_API_KEY / RAPIDAPI_KEY also accepted)

# Auth & security
JWT_SECRET=...                        # set a stable value on Render — rotating it logs everyone out
ADMIN_API_TOKEN=...                   # admin / sync scripts
ADMIN_SEED_PASSWORD=...               # initial admin password (run bin/rails admin:create_admin)
ALLOWED_ORIGINS=http://localhost:3000 # production: https://your-app.onrender.com

# Free Render / custom domain
APP_HOST=your-app.onrender.com        # hostname only; also auto-reads RENDER_EXTERNAL_HOSTNAME
ALLOWED_HOSTS=                        # optional extra comma-separated hostnames

# App behaviour
APP_FOCUS=clubs                       # clubs | wc | both
API_QUOTA_MODE=free                   # free (throttled jobs) | paid (restore aggressive polling)
PUSH_NOTIFICATIONS=paused             # enabled to activate Web Push
ASSET_HOST=                           # optional CDN host for static assets (production)

# Ops notes (Render free tier)
# - Set JWT_SECRET and ADMIN_SEED_PASSWORD as persistent env vars (not generated per deploy).
# - The app pings /up every 4 min while a tab is open (useKeepAlive) to reduce cold starts.
# - For 24/7 uptime, use an external pinger on https://YOUR_HOST/up or upgrade the dyno.
# - Free API-Football (~100 req/day): keep API_QUOTA_MODE=free; live sync runs every 30 minutes.

# Web Push (optional)
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:you@example.com

# Optional
FOOTBALL_DATA_API_KEY=...             # one-off WC metadata imports
SENTRY_DSN=...
```

Generate VAPID keys: `rails webpush:generate_keys`

### Install & run

```bash
bundle install
npm install
rails db:create db:migrate db:seed
```

Start all dev processes (Rails :3000, Vite HMR :3036, Solid Queue worker):

```bash
bin/dev
```

Requires [foreman](https://github.com/ddollar/foreman) (`gem install foreman`). Without foreman, `bin/dev` falls back to starting Rails and Vite directly.

Individual processes (from `Procfile.dev`):

```bash
bin/rails s -p 3000
bin/vite dev
bin/rails solid_queue:start
```

The app is served from **:3000**; Vite assets are proxied via `vite_rails`.

---

## Deployment (Fly.io free)

Preferred free host (replaces Render). Config: `fly.toml`.

### One-time setup

```bash
# CLI (if needed)
curl -L https://fly.io/install.sh | sh
export PATH="$HOME/.fly/bin:$PATH"

fly auth login
fly apps create golazo-app --org personal   # skip if app name already taken; edit fly.toml
```

**Postgres (free):** create a free DB at [Neon](https://console.neon.tech) or [Supabase](https://supabase.com), copy the connection string, then:

```bash
# Generate secrets locally
ruby -e 'require "securerandom"; puts SecureRandom.hex(64)'   # SECRET_KEY_BASE
ruby -e 'require "securerandom"; puts SecureRandom.hex(32)'   # JWT_SECRET / ADMIN_API_TOKEN

fly secrets set \
  SECRET_KEY_BASE=... \
  JWT_SECRET=... \
  APISPORTS_KEY=... \
  ADMIN_API_TOKEN=... \
  DATABASE_URL='postgresql://USER:PASS@HOST/DB?sslmode=require' \
  APP_HOST=golazo-app.fly.dev \
  ALLOWED_ORIGINS=https://golazo-app.fly.dev \
  APP_FOCUS=clubs \
  API_QUOTA_MODE=free \
  PUSH_NOTIFICATIONS=paused
```

Optional: `RAILS_MASTER_KEY` if you have `config/master.key` (SMTP credentials only; not required to boot).

### Deploy

```bash
fly deploy
fly status
fly open
```

Health check: `https://golazo-app.fly.dev/up`  
With `min_machines_running = 0` the VM stops when idle (cold start on next request). Set `min_machines_running = 1` only if you accept always-on usage against your free allowance.

### Legacy: Render.com

`render.yaml` remains for reference. Unpaid Render invoices block that account until paid or closed.

When you upgrade to a paid API-Football plan, set `API_QUOTA_MODE=paid` and tighten schedules in `config/recurring.yml` (e.g. live every 30 seconds).

---

## License

Private — all rights reserved.
