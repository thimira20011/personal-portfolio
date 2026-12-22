# Thimira Niranjaya — Developer Portfolio & Edge API

The full-stack personal portfolio for [thimira.tech](https://www.thimira.tech), showcasing my work in backend engineering, cloud infrastructure, systems programming, and AI. I'm an Information Systems undergraduate at Sabaragamuwa University of Sri Lanka, seeking a software engineering internship.

Built with a React + Vite frontend on an ink-black, warm-sand, and electric-lime palette — paired with a zero-dependency **Cloudflare Workers + D1 + Workers AI** backend live at [api.thimira.tech](https://api.thimira.tech/docs).

**[Live portfolio](https://www.thimira.tech)** · **[Live API Docs](https://api.thimira.tech/docs)** · **[Selected work](#selected-work)** · **[Run locally](#run-locally)** · **[Design system](DESIGN.md)**

<p align="center">
  <img src="public/images/social-preview.png" alt="Thimira Niranjaya — Backend, Cloud & Systems Engineering portfolio preview" width="600" />
</p>

## What’s inside

- **Live Hero Engineering Workbench:** interactive 3-tab hero workstation topped with a Dynamic Island–style live telemetry pill (`api.thimira.tech` PoP & D1 latency, Sri Lanka clock, global D1 coffee brew, lighting toggle, and `⌘K` expand):
  - **Terminal:** embedded live shell (`whoami`, `projects`, `stack`, `activity`, `ping`, `ask <question>` powered by Workers AI LLaMA 3.3).
  - **Edge Trace:** interactive SVG request topology (`Browser → Cloudflare Worker → D1 / Workers AI / Origin Sync`) with a real **"Fire Live Edge Probe"** button and live RTT micro-sparkline.
  - **Live Pulse:** TUI observability view showing edge/D1/NearU gauges, recent GitHub repos, and latest synced Medium RSS article.
- **Engineering Console (`⌘K`) & Workers AI Assistant:** terminal modal supporting quick navigation (`projects`, `stack`, `cv`, `brew`, `activity`) and `ask <question>` powered by Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) grounded strictly on verified portfolio facts with clickable source citations.
- **Animated SVG Architecture Blueprints:** interactive system-flow diagrams inside selected case studies with animated packet streams and hop-by-hop engineering breakdowns.
- **Live Edge Telemetry & Spatial Visitor Blueprint:** displays live edge status (`api.thimira.tech`), D1 latency, NearU demo health probe, live GitHub push activity, and an anonymous city-level visitor map powered by `request.cf` (zero PII stored).
- **Auto-Synced Medium Writing:** merges live Medium RSS articles (10-minute Cloudflare D1 cache) into the Technical Writing section automatically, deduplicating against curated entries.
- **First-Party Edge Contact Inbox:** topic-tagged contact form (`POST /api/contact`) with honeypot filtering, hashed-IP rate limiting, Cloudflare D1 persistence (`contact_messages`), and optional Discord/Telegram/Resend notifications via Cloudflare Worker Secrets.
- **Project Case Studies:** selected work with problem, my contribution, outcome, architecture decisions, browser-framed previews, source links, and demos.
- **Experience, Résumés & Credentials:** separate Software Engineering and DevOps PDFs, awards, LinkedIn/Microsoft/Coursera credentials, shared ambient motion controls, and full keyboard/reduced-motion accessibility.

## Selected work

Each project links to its own implementation; its engineering story is presented in the portfolio.

| Project | Focus | Explore |
| --- | --- | --- |
| **NearU** | Real-time campus ride sharing with .NET 10, SignalR, Redis, PostGIS, and 11-container AWS Lightsail VPS + S3 + Vercel | [Repositories](https://github.com/Nearu-Project-SUSL) · [Live demo](https://nearusab.me) |
| **Windows Dynamic Island** | Native Windows 11 floating utility pill in Rust, Win32, Direct2D, GSMTC, and React/WebView2 | [Source](https://github.com/thimira20011/windows-dynamic-island) · [Project site](https://thimira20011.github.io/windows-dynamic-island/) |
| **GridWalk AI** | Multi-agent fault analysis and recovery planning for microgrids (1st Runner-Up, AI Hackathon 2026) | [Source](https://github.com/Dileesha001/GridWalk-AI) · [Demonstration](https://youtu.be/gPm9pV6GcR4) |
| **GreenOps Intelligence Hub** | Cloud telemetry, Roslyn static code analysis, and Software Carbon Intensity (SCI) engine | [Source](https://github.com/thimira20011/GreenOps-Intelligence-Hub) |
| **AyurFlow** | Member A: Go/Gin API, Argon2id auth, authorization, transactional auditing, and DevOps | [Source](https://github.com/thimira20011/AyurFlow) |

## Technology

| Area | Implementation |
| --- | --- |
| Frontend UI | React 18, JavaScript, Vite 8 (with `React.lazy` code-splitting) |
| Styling | Semantic CSS custom properties (`src/index.css`), WCAG 2.2 AA contrast & touch targets, finite motion layers (`src/lively.css`) |
| Animation | Native CSS transitions/keyframes, Web Animations API (`useReveal`), SVG packet blueprints |
| Typography | Self-hosted Bricolage Grotesque & Manrope variable WOFF2 with metric-matched fallbacks + monospace technical accents |
| Icons | Lucide React (`lucide-react`) |
| Edge Backend | Zero-dependency TypeScript Cloudflare Worker (`worker/`), live at `api.thimira.tech` (WAF allowlist + edge rate limit) |
| Edge Database | Cloudflare D1 (SQLite) — counters, visitor pings, atomic rate limits, SWR/AI prompt cache, 90-day contact inbox |
| AI Assistant | Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) with daily quota cap & prompt caching |
| Analytics | Vercel Web Analytics |
| Security | Strict CSP (SHA-256 inline script hash), HSTS, Origin checks, bounded JSON payloads, `toSafeHref()` sanitization |
| Tests & CI | Vitest 5, jsdom, React DOM test utilities + GitHub Actions (`ci.yml` & `deploy-worker.yml`) |

## Edge API (`worker/`)

The backend lives in [`worker/`](worker/) and serves `https://api.thimira.tech` with full OpenAPI 3.1 documentation at [`/docs`](https://api.thimira.tech/docs) and [`/openapi.json`](https://api.thimira.tech/openapi.json):

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Worker colo, D1 ping latency, Colombo desk time, cached NearU demo probe |
| `GET / POST /api/desk/coffee` | Global desk coffee counter in Cloudflare D1 (rate-limited) |
| `GET /api/activity` | Live GitHub push pulse + Medium RSS feed cached in D1 (10-min TTL + 6-hour Cron refresh) |
| `GET / POST /api/pings` | Anonymous city-level visitor pins derived from `request.cf` (no raw IPs stored) |
| `POST /api/ask` | Grounded recruiter Q&A using Workers AI LLaMA 3.3 with deterministic fallback & citations |
| `POST /api/contact` | First-party contact inbox stored in D1 (`contact_messages`) with honeypot, rate limiting, and optional notification webhooks |

### Optional Worker Notification Secrets

Contact messages are always stored safely in D1 (`contact_messages`). To enable instant notifications, set any combination of these secrets via Cloudflare Dashboard (**Workers & Pages → `thimira-portfolio-api` → Settings → Variables and Secrets**) or `wrangler secret put`:

- **Discord:** `DISCORD_WEBHOOK_URL`
- **Telegram:** `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`
- **Resend Email:** `RESEND_API_KEY` (and optionally `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`)

Never commit secrets into `worker/wrangler.jsonc` or source files.

## Run locally

Install Git, Node.js 22.22.2 or newer, and npm.

### Frontend

```sh
git clone https://github.com/thimira20011/personal-portfolio.git
cd personal-portfolio
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). By default, the frontend talks to the live edge API at `https://api.thimira.tech` (override with `VITE_API_BASE_URL=http://127.0.0.1:8787` when running the Worker locally).

### Edge API Worker (optional local dev)

```sh
cd worker
npm ci
npm run db:migrate:local
npm run dev
```

### Commands

| Command | Scope | Purpose |
| --- | --- | --- |
| `npm start` | Root | Start Vite frontend dev server (`localhost:3000`) |
| `npm test` | Root | Run frontend Vitest interaction suite once |
| `npm run build` | Root | Create optimized production build in `build/` |
| `npm run preview` | Root | Preview production build at `localhost:4173` |
| `npm run typecheck` | `worker/` | Run TypeScript check (`tsc --noEmit`) |
| `npm test` | `worker/` | Run Worker API Vitest suite |
| `npm run deploy` | `worker/` | Deploy Worker to Cloudflare (`api.thimira.tech`) |
| `npm run db:migrate:remote` | `worker/` | Apply D1 SQL migrations to production database |

## Project structure

```text
.github/workflows/
  ci.yml                     Frontend test & build CI
  deploy-worker.yml          Worker typecheck, test, and Cloudflare deploy
docs/
  IMAGES.md                  Screenshot sources and WebP responsive records
  FONTS.md                   Self-hosted font origins and SIL OFL licenses
public/
  certificates/              Compressed certificate PDFs
  cv/                        Software engineering and DevOps résumés
  fonts/                     Self-hosted variable WOFF2 fonts
  images/                    Portrait and WebP project screenshots
    responsive/              320 / 640 / 960 WebP responsive variants
  favicon.svg                Static SVG / PNG / Apple Touch favicons
  robots.txt                 Crawler directives
  sitemap.xml                Canonical URL map
src/
  App.jsx                    Theme, shared pause state, activity sync, console, and layout
  components/
    PortfolioSections.jsx    Navigation, hero, projects, about, and credentials
    SupportingSections.jsx   Experience, awards, RSS-synced writing, contact form, footer
    HeroWorkbench.jsx        Dynamic Island pill + 3-tab Terminal, Edge Trace & Live Pulse
    ConsoleOutput.jsx        Shared terminal/AI citation renderer for inline & modal console
    ArchitectureBlueprint.jsx Animated SVG system diagrams for selected case studies
    EngineeringConsole.jsx   ⌘K modal terminal & Workers AI Q&A client
    LiveEdgePanel.jsx        Edge telemetry strip & Spatial Visitor Blueprint map
    AmbientBackground.jsx    Decorative pixel layers and background graphics
  data/
    portfolio.js             Personal content, projects, credentials, and links
    projectStories.js        Selected-project narratives and architecture flows
    imageProps.js            Intrinsic image dimensions and WebP responsive srcSets
  hooks/
    useEngineeringConsole.js Shared terminal command & Workers AI state hook
    useReveal.js             Once-only viewport entrances
  services/
    portfolioApi.js          Typed/timeout-safe fetch client for api.thimira.tech
  index.css                  Theme tokens, typography, semantic layout, and components
  lively.css                 Animation, film grain, blueprint, and interaction styles
worker/
  migrations/                D1 SQL migrations (0001_init.sql, 0002_contact_messages.sql)
  src/
    index.ts                 Zero-dependency Fetch API router, D1, Workers AI, Cron
    openapi.ts               OpenAPI 3.1 schema & interactive HTML /docs page
    profileContext.ts        Verified profile context & citation matcher for /api/ask
    env-secrets.d.ts         Optional notification secret typings on Env
    index.test.ts            Vitest Worker endpoint tests
  wrangler.jsonc             Cloudflare Worker, D1, Workers AI, Cron & observability config
```

## Deployment

- **Frontend (Vercel):** pushing to `main` deploys the React/Vite app to `https://www.thimira.tech` via `vercel.json` (`npm run build` → `build/`).
- **Edge Backend (Cloudflare Workers):** `.github/workflows/deploy-worker.yml` typechecks and tests `worker/` on every push/PR touching `worker/`. Add `CLOUDFLARE_API_TOKEN` to GitHub Actions repository secrets to enable automatic Worker deployment on pushes to `main`.

## Design and asset records

- [DESIGN.md](DESIGN.md) — color palette, typography (including `--mono`), layout, Hero Engineering Workbench, SVG blueprints, Engineering Console, and Live Edge Telemetry system.
- [Image provenance](docs/IMAGES.md) — screenshot sources and WebP responsive variant records.
- [Font origins and licenses](docs/FONTS.md) — self-hosted font sources and SIL Open Font License files.
