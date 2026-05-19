# FAST Gateway Agent Instructions

## Commands & Scripts
- **Start Dev Server**: `npm run dev`
- **Run Tests**: Use the custom test script via `node run-tests.js`. This script spawns the gateway and a mock downstream server (`test-server.js`), executes HTTP requests, and verifies behavior. Wait for tests to gracefully exit (it writes evidence to `../.sisyphus/evidence/`).

## Architecture & Boundaries
- **Core Role**: Express-based reverse proxy using `http-proxy-middleware`. 
- **Routing Rules**: 
  - `/api/auth/*` proxies to the Auth Service (prefix `/api/auth` is stripped -> e.g., `/api/auth/register` becomes `/register`).
  - `/api/*` proxies to the Aggregator service.
- **Authentication**: JWT token verification is handled at the gateway via `src/middleware/auth.middleware.js` (except for public paths like `/login`, `/register`).

## Security & Header Conventions (CRITICAL)
- **Header Stripping**: The gateway intentionally removes inbound `x-user-id` and `x-user-email` headers to prevent spoofing. **Do not remove this logic.**
- **Header Injection**:
  - After validating the JWT, the gateway injects `X-User-Id` and `X-User-Email` for downstream services to consume.
  - It injects `X-Internal-Auth` (using `INTERNAL_AUTH_SECRET`) to prove gateway-trust to downstream services.

## Setup & Quirks
- **Environment Variables**: The service strictly enforces required environment variables in `src/config/index.js` (`JWT_SECRET` and `INTERNAL_AUTH_SECRET`). The application will instantly `process.exit(1)` if they are missing. Use `.env.example` as a baseline.
- **Proxy Error Handling**: Custom mapping is applied in proxy middlewares (e.g. `src/proxy/auth.proxy.js` maps `ECONNREFUSED` to 502 and `ETIMEDOUT` to 504). Follow this pattern when adding new proxies.

## FAST AI Code Review Agent

- **Tahap 1 — Identifikasi Konteks** (service=Gateway, framework=Node/Express, layer=middleware/proxy/routes)
- **Tahap 2 — Review Logika Bisnis (UNTUK GATEWAY)**:
  - JWT diverifikasi **sebelum** request diteruskan
  - `X-User-Id` disisipkan setelah JWT decode berhasil
  - Routing sesuai spec: `/api/v1/auth/*`, `/api/v1/onboarding`, `/api/v1/user-settings/*` langsung ke Auth; sisanya ke Aggregator sesuai tabel
  - Rate limiter ketat di `/auth/login`
  - CORS hanya izinkan domain frontend (bukan `*`)
- **Tahap 3 — Review Keamanan (Gateway-relevant)**: CORS allowlist, rate limiting, error message tidak bocorkan internal, secret tidak hardcoded
- **Tahap 4 — Konsistensi nama & struktur**: response `{success,message,data|errors}`
- **Mandatory “Spec vs Repo Mismatches” callout**: `/api/v1/*` vs current `/api/*` routing (must be recorded if mismatch exists)

**Key Files to Review**:
- `fast-gateway/src/app.js`
- `fast-gateway/src/middleware/auth.middleware.js`
- `fast-gateway/src/middleware/rateLimiter.middleware.js`
- `fast-gateway/src/proxy/auth.proxy.js`
- `fast-gateway/src/proxy/aggregator.proxy.js`
- `fast-gateway/src/config/index.js`

**Important Links**:
- Canonical Prompt Artifact: [docs/ai/FAST_AI_CODE_REVIEW_AGENT_SYSTEM_PROMPT.md](../docs/ai/FAST_AI_CODE_REVIEW_AGENT_SYSTEM_PROMPT.md)
- Evidence Template: [docs/ai/AI_REVIEW_EVIDENCE_TEMPLATE.md](../docs/ai/AI_REVIEW_EVIDENCE_TEMPLATE.md)