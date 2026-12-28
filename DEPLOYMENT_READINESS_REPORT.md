# Production Backend Deployment Readiness Report

Date: **2026-12-28**
Project: StartupGrowth
Scope: Production deployment readiness only. The four approved official PDFs were **not uploaded**. No RLS policy, database schema, authentication rule or frontend UI was changed.

## 1. Current deployment status

### Frontend site (Freebuff Sites)

- **Preview:** `https://scheme-setu-bygd91-preview.freebuff.site` is published and returns HTTP 200.
- **Production:** the production environment is not deployed and not published. The current configured production name is `https://startupgrowth.freebuff.site`. `site.json` was corrected to this current URL; the older `scheme-setu-bygd91.freebuff.site` host is not the current production URL.
- `deploy/worker.js` only serves static assets with `env.ASSETS.fetch(request)`. The site host does not run Python, gunicorn or containers, and does not provide a persistent filesystem.
- `GET /api/health` on the old production host returned 404. On the preview host it returned the SPA `index.html` with HTTP 200. This confirms that no Flask backend is deployed behind the site.

### Flask backend

- The Flask backend is **not deployed**.
- No Flask or gunicorn process is listening in the workspace.
- `backend/data/chroma` does not exist. No production knowledge base was created.
- Local configuration loads `GEMINI_API_KEY` from `backend/.env`. Supabase values load locally through the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` fallback from root `.env.local`. Those values are not present in `backend/.env`, so the deployed backend must receive explicit `SUPABASE_URL` and `SUPABASE_ANON_KEY` values.
- Secret variable names were checked without printing values. No secret was copied into any file, report or command output.

## 2. Suitable deployment configuration with persistent storage

**Chosen configuration: Render Web Service with a Render Persistent Disk, defined in `render.yaml`.**

Why this fits:

- Runs Python 3.12 and gunicorn as a long-lived web service.
- Provides HTTPS and a public service URL.
- Provides a persistent SSD disk that survives restarts and deploys.
- Supports dashboard-managed secret environment variables.
- Has an HTTP health check path.

`render.yaml` settings:

| Setting | Value |
|---|---|
| Service name | `startupgrowth-api` |
| Runtime | Python 3.12.3 |
| Region | Singapore |
| Root directory | `backend` |
| Build command | `pip install -r requirements.txt` |
| Start command | `gunicorn --workers 1 --threads 4 --timeout 120 --bind 0.0.0.0:$PORT "app:create_app()"` |
| Health check | `/api/health` |
| Persistent disk | 1 GB mounted at `/var/data` |
| `CHROMA_DIR` | `/var/data/chroma` |
| Allowed origins | `https://startupgrowth.freebuff.site`, `https://scheme-setu-bygd91-preview.freebuff.site` |
| Secret variables | `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` with `sync: false` |
| Rate limits | 20 ask/min and 30 retrieve/min per client IP, 60-second window |
| Proxy setting | `TRUSTED_CLIENT_IP_HEADER=CF-Connecting-IP` (set and protected by Cloudflare) |
| Instances | `numInstances: 1` (in-memory limiter and one-instance disk) |

`gunicorn>=22,<24` was added to `backend/requirements.txt`. The current environment has gunicorn 23.0.0 installed and tested.

**Note:** Render persistent disks require a paid instance plan. The Blueprint uses `plan: 0.5c-512mb` (0.5 CPU, 512 MB RAM, the current ID for the legacy `starter` plan). 512 MB is a low memory budget for Python, ChromaDB and PDF processing; use `1c-2g` if memory errors occur. Persistent disks disable zero-downtime deploys. Confirm the current Render pricing and region availability in the dashboard before creating the service.

## 3. Environment variables configured securely

`render.yaml` declares non-secret settings directly and uses `sync: false` for secrets:

- `GEMINI_API_KEY` — enter in Render Dashboard. Copy from the existing project secret/`backend/.env` on your side. Never put it in a `VITE_` variable.
- `SUPABASE_URL` — enter in Render Dashboard from the Supabase project settings or root `.env.local`.
- `SUPABASE_ANON_KEY` — enter the publishable/anon key in Render Dashboard from the Supabase project settings or root `.env.local`. No service role key is needed.
- `FRONTEND_ORIGINS` — set in `render.yaml` to the current production and preview frontend origins.
- `CHROMA_DIR` — `/var/data/chroma`, on the mounted persistent disk.
- `GEMINI_MODEL`, `GEMINI_EMBEDDING_MODEL`, `GEMINI_EMBEDDING_DIMENSIONS`, `GEMINI_TIMEOUT_SECONDS`, `CHROMA_COLLECTION`, `RAG_TOP_K`, `RAG_MIN_SIMILARITY`, `CHUNK_SIZE`, `CHUNK_OVERLAP`, `MAX_PDF_MB`, `MAX_PDF_PAGES` — non-secret values in `render.yaml`.
- `RATE_LIMIT_ASK_PER_MINUTE`, `RATE_LIMIT_RETRIEVE_PER_MINUTE`, `RATE_LIMIT_WINDOW_SECONDS`, `TRUSTED_CLIENT_IP_HEADER` — non-secret values in `render.yaml`.

`backend/.env.example` was updated with the new rate-limit and proxy variables and a production `CHROMA_DIR` note. `.gitignore` ignores `.env` and `.env.*` except `.env.example`.

## 4. Frontend `VITE_API_BASE_URL`

- The frontend already reads `import.meta.env.VITE_API_BASE_URL` in `frontend/src/lib/aiApi.js` and `frontend/src/lib/adminDocumentsApi.js`.
- **The value cannot be finalized yet** because the Render backend has not been created, so no deployed backend URL exists.
- `frontend/.env.example` now documents the production format:
  `VITE_API_BASE_URL=https://<render-service-url>` with no trailing slash.
- **Manual step after Render deploy:** set `VITE_API_BASE_URL` to the Render service HTTPS origin in the project secret settings (written to root `.env.local`), then rebuild the frontend (`cd frontend && npm ci && npm run build`) and redeploy the site through Freebuff Sites. If the production frontend URL changes, update `FRONTEND_ORIGINS` in Render to match.

## 5. Supabase admin authentication

- Authentication code was not weakened. Protected endpoints still require `Authorization: Bearer <Supabase access token>` and verify the caller's `profiles.role = 'admin'` through Supabase Auth and existing RLS.
- No service role key is used. No RLS policy was changed.
- The backend successfully loaded the Supabase URL and anon key locally and reached Supabase.
- Live negative checks against the real Supabase endpoint passed:
  - `POST /api/documents/upload` with no token -> **401 `admin_auth_required`**
  - `POST /api/documents/upload` with an invalid token -> **401 `admin_session_invalid`**
  - `GET /api/documents` with no token -> **401 `admin_auth_required`**
  - `GET /api/documents` with an invalid token -> **401 `admin_session_invalid`**
- The unit tests also verify the full verifier flow with stubbed admin, beneficiary and expired sessions: admin passes, beneficiary gets 403, expired token gets 401.
- **Not verified live:** a successful admin login and successful admin document listing, because no real Supabase administrator session token is available in the workspace. This requires the manual browser sign-in check at `/admin/documents` after deploy.

## 6. Deployment readiness tests run locally

Production-style local server: gunicorn 23.0.0, one worker, four threads, temporary `CHROMA_DIR=/tmp/startupgrowth-readiness/chroma`, production/preview origins in `FRONTEND_ORIGINS`.

| Check | Result |
|---|---|
| Backend unit tests | **17/17 passed** |
| `GET /api/health` | **200**, `status: needs_documents`, `gemini_configured: true`, `documents_indexed: 0`, `chunks_indexed: 0` |
| CORS preflight from `https://startupgrowth.freebuff.site` | **200**, `Access-Control-Allow-Origin` matches the allowed origin |
| CORS preflight from disallowed origin | No `Access-Control-Allow-Origin` header returned |
| `GET /api/documents` without token | **401 `admin_auth_required`** |
| `GET /api/documents` with invalid Supabase token | **401 `admin_session_invalid`** |
| `POST /api/documents/upload` without/invalid token | **401 `admin_auth_required` / `admin_session_invalid`** |
| `POST /api/retrieve` with empty index | **200**, `has_documents: false`, `count: 0` |
| `POST /api/ask` English with empty index | **200**, localized safe "no verified documents" answer, `grounded: false` |
| `POST /api/ask` Tamil with empty index | **200**, localized safe answer, `grounded: false` |
| `POST /api/ask` Hindi with empty index | **200**, localized safe answer, `grounded: false` |
| Rate limit test | 3 allowed `/api/ask` requests, 4th returned **429 `rate_limited`** with `Retry-After: 60` |
| Retrieve rate limit test | 2 allowed requests, 3rd returned **429 `rate_limited`** |
| Trusted client IP header | Two clients with different `CF-Connecting-IP` values get separate buckets; changing `X-Forwarded-For` does not bypass the limit |
| Untrusted header fallback | With no trusted header configured, or with an invalid value, `CF-Connecting-IP` and `X-Forwarded-For` are ignored |
| Persistent disk path | `chroma.sqlite3` created under the configured temp `CHROMA_DIR` |
| Production index | `backend/data/chroma` absent; no production upload occurred |

## 7. Rate limiting added

`backend/app/services/rate_limit.py` adds an in-memory sliding-window limiter per client IP.

- `/api/ask`: default **20 requests per 60 seconds** per IP.
- `/api/retrieve`: default **30 requests per 60 seconds** per IP.
- Blocked requests return HTTP **429** with error code `rate_limited`, a safe message and a `Retry-After` header.
- Limits are configurable with `RATE_LIMIT_ASK_PER_MINUTE`, `RATE_LIMIT_RETRIEVE_PER_MINUTE` and `RATE_LIMIT_WINDOW_SECONDS`.
- **Client IP:** on Render, `TRUSTED_CLIENT_IP_HEADER=CF-Connecting-IP` makes the app use the client IP that Cloudflare sets. Render keeps client-supplied `X-Forwarded-For` entries and appends its own proxy hops, so the app does not use `X-Forwarded-For` for rate limiting. Werkzeug `ProxyFix` was removed. Locally the trusted header is empty, so all forwarded headers are ignored.
- **Header validation:** only `CF-Connecting-IP` is accepted as the trusted header. The value must be one valid IP address; lists and malformed values fall back to the socket peer address. Other header names are ignored even if configured.
- **Single instance:** the Blueprint sets `numInstances: 1` and gunicorn uses one worker with four threads. The limiter uses a lock, so its state is shared by the threads. A restart resets the counters. Multiple instances or workers would not share limits and need a shared store.
- **Bounded memory:** the limiter caps tracked keys at 10,000 and drops stale or oldest keys.

## 8. Manual steps you must complete

1. **Create the Render Blueprint service.** Connect the GitHub repository containing this branch to Render, choose **New > Blueprint**, and use `render.yaml` at the repository root. Confirm the branch is the one you want deployed.
2. **Enter the three secret values in Render** when prompted: `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Use the existing project values. Do not send them in chat and do not commit them.
3. **Confirm the paid plan and disk.** The Render service must use a plan that supports persistent disks (not `free`). Confirm disk `chroma-data` is mounted at `/var/data`, `CHROMA_DIR` is `/var/data/chroma`, and the service has one instance. Consider `1c-2g` if 512 MB is too small for ChromaDB startup or PDF uploads.
4. **Wait for the deploy and copy the Render backend HTTPS URL.** Check `GET <backend-url>/api/health`. Before documents are uploaded it should return `status: needs_documents`, `gemini_configured: true`, `documents_indexed: 0`.
5. **Set `VITE_API_BASE_URL`.** Add the Render backend URL to the project secret settings as `VITE_API_BASE_URL=https://<backend-url>` (no trailing slash). Rebuild the frontend and deploy/publish the site. The production site is currently not published; publish it when you are ready.
6. **Check CORS in the browser.** Open the deployed frontend and confirm the AI health check and `/api/ask` requests reach the Render backend without CORS errors.
7. **Confirm Supabase admin authentication in the browser.** Sign in with your existing administrator account at `/admin/documents`. Confirm the document list loads with 0 documents. Check that `profiles.role = 'admin'` for that account in Supabase if it does not load. This is the live positive check that could not be run here.
8. **Check Supabase Auth redirect URLs.** In Supabase Authentication > URL Configuration, ensure `<production-origin>/login` and `<production-origin>/reset-password` are present for `https://startupgrowth.freebuff.site` and the preview origin if used.
9. **Keep documents unuploaded until you approve the upload.** When you approve, upload the four ready PDFs through `/admin/documents` using `knowledge_base/nsfdc_official/rag_ready/upload_plan.json`, then verify `GET /api/health` changes to `ready` with 4 documents and 24 chunks.

## 9. Unresolved or blocked items

- **Backend is not deployed yet.** It needs your Render account and secret values. Until then, `VITE_API_BASE_URL` cannot point to a real deployed backend.
- **Production frontend is not published yet.** Only the preview environment is published.
- **Live positive admin authentication is not tested.** No real Supabase administrator token is available in this workspace. Negative checks and verifier unit tests pass.
- **Production knowledge base is empty.** This is intentional. The four approved PDFs were not uploaded.
- **Rate limit is in memory and single-instance.** Fine for the current one-instance Blueprint; requires a shared store if the service is scaled horizontally. Limits reset on every restart or deploy.
- **Platform availability.** No managed hosting integration was available through the current service catalog, so the Render Blueprint is prepared for manual deployment. Confirm Render's current plan and pricing in your account.

## 10. Final deployment-security review (2026-12-28)

### Security checklist

| Check | Result |
| --- | --- |
| Flask rate limit identifies the real client IP behind Render | **Pass after fix.** The app now reads `REMOTE_ADDR` from `CF-Connecting-IP`, which Cloudflare sets and protects. A live probe of a Render service on 2026-12-28 showed Render keeps client `X-Forwarded-For` entries and appends proxy hops, so old `ProxyFix(x_for=1)` used a shared internal proxy IP. |
| Forwarded IP headers are trusted only from the hosting proxy | **Pass.** `ProxyFix` is removed. Only `CF-Connecting-IP` is accepted when `TRUSTED_CLIENT_IP_HEADER` is set. The value must be one valid IP. `X-Forwarded-For`, `True-Client-IP`, host and proto headers are ignored. Locally the setting is empty. |
| Rate limiter works with one instance | **Pass.** `render.yaml` sets `numInstances: 1`. Gunicorn runs one worker and four threads. The limiter uses a thread lock. Heap growth is bounded to 10,000 keys. |
| ChromaDB reads and writes use `/var/data/chroma` | **Pass in local test.** A write, process restart and read from a second process kept all chunks. `vector_store.py` creates the directory and uses `chromadb.PersistentClient`. `render.yaml` mounts the disk at `/var/data` and sets `CHROMA_DIR=/var/data/chroma`. **Not checked on Render** because the service is not deployed. |
| Secrets are not logged or exposed to the browser | **Pass.** `GEMINI_API_KEY` is sent only in the `x-goog-api-key` header. No route returns it. Backend logs have no key or header dumps. Vite config now loads only `VITE_` variables from the root env file. `render.yaml` uses `sync: false` for `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY`. `.env` files are ignored by Git. |
| `render.yaml` and instructions are valid | **Pass with notes.** YAML parses. Runtime, region, root directory, disk, health path, env vars and secret prompts match the Render Blueprint reference. `plan: 0.5c-512mb` is the current ID for legacy `starter`; 512 MB RAM is a risk. Render Blueprint fields were checked against the current docs. |
| No deploy, upload, RLS or schema change | **Pass.** No deployment or upload was run. No database schema or RLS policy was touched. |

### Remaining risks

1. **Trust depends on the Render edge.** `CF-Connecting-IP` is safe only while the service is reachable through Render and Cloudflare. If the app is moved to a host without that edge, clear `TRUSTED_CLIENT_IP_HEADER` or add a host-specific trusted proxy check.
2. **In-memory limits reset on restart.** A deploy or crash clears all counters. Scaling past one instance or adding more gunicorn workers would bypass the per-IP limit.
3. **512 MB plan memory.** Python, ChromaDB and PDF parsing may exceed 512 MB on large uploads. Use `1c-2g` if needed.
4. **Disk mount is not tested on Render.** Confirm `/var/data/chroma/chroma.sqlite3` exists after the first upload and survives a manual restart.
5. **Public admin endpoints have no rate limit.** `/api/documents` and `/api/documents/upload` rely on Supabase token validation. Add a limiter if abuse is seen.
6. **Preview origin stays allowed.** `FRONTEND_ORIGINS` includes the preview site. Remove it if the preview should not call the production API.
7. **Health check does not test Gemini or Supabase.** `/api/health` reports configuration and index counts only.

## 11. Follow-up client-IP trust review (2026-12-28)

### Findings

| Question | Result |
| --- | --- |
| Can the public Render URL be reached directly, bypassing Cloudflare? | **The public URL is reachable by anyone, but it does not bypass Render's Cloudflare edge.** Any client can call `https://<service>.onrender.com` without going through a Cloudflare zone that you own. Render's docs state that all inbound traffic to Render web services passes through Cloudflare's global network and that the app port is **not directly reachable** from the public internet. Live requests to `httpbin.onrender.com` resolved to Cloudflare addresses and returned `cdn-loop: cloudflare`, `cf-ray` and a Cloudflare-set `cf-connecting-ip`. |
| Can a direct request spoof `CF-Connecting-IP`? | **No, on Render.** A live probe on a Render-hosted service sent `CF-Connecting-IP: 198.51.100.7` to `https://httpbin.onrender.com/headers`. Cloudflare refused it with **HTTP 403, error code 1000**, before it reached the app. Cloudflare's error 1000 documentation lists a request that includes `CF-Connecting-IP` as a cause. A forged `True-Client-IP` was overwritten with the real client IP. A forged `X-Forwarded-For` was kept as the leftmost value, so it remains untrusted. |
| What do current provider docs say? | Render's Web Services docs say the app port is not directly reachable. Render's DDoS docs say all inbound web-service traffic passes through Cloudflare. Render's PocketBase guide recommends `CF-Connecting-IP` and says Cloudflare writes it on every request and overwrites whatever the caller sent. Cloudflare's header docs say `CF-Connecting-IP` is the single client IP and `x-real-ip` is stripped when no Worker runs. |
| Should the app keep trusting `CF-Connecting-IP`? | **Yes, for this public Render Web Service only.** Requests are guaranteed to pass through Render's Cloudflare edge, the app port is not directly reachable, and the edge rejects a caller-supplied `CF-Connecting-IP`. The condition in the review request is met. If the app moves to another host, a private Render service, or a different proxy chain, clear `TRUSTED_CLIENT_IP_HEADER` until that path is verified. |

### Required manual configuration

1. Keep `TRUSTED_CLIENT_IP_HEADER=CF-Connecting-IP` in the Render Blueprint or Dashboard. It is already set in `render.yaml`.
2. Keep the backend as a **public Render Web Service** on one instance. Do not change it to a private service or add a second reverse proxy in front of it while this setting is enabled.
3. Use the Render `onrender.com` URL, or a Render-managed custom domain that points directly to Render. If you add your own Cloudflare proxy, re-test client-IP behavior first; a second proxy can change or block the header.
4. After deploy, run two outside checks: a request with a fake `CF-Connecting-IP` must return **403, error code 1000** from the edge; do not see app JSON. Then confirm that two real clients get separate rate-limit buckets and that changing `X-Forwarded-For` does not reset a bucket.
5. If Render changes its edge behavior, or the service moves, clear `TRUSTED_CLIENT_IP_HEADER` before accepting traffic.

No rate-limiter, authentication, RLS, schema, UI or upload change was made. No deploy or document upload was run.
