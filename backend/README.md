# StartupGrowth Flask RAG Backend (Phase 3)

This folder contains the Flask API for the AI Scheme Assistant. It retrieves
passages only from official scheme PDFs uploaded by an administrator. It does
not use the fictional sample scheme records as AI knowledge.

## Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service status, model names and index counts. No secret is returned. |
| `POST` | `/api/documents/upload` | Administrator Supabase session | Validate a PDF, extract and clean text, split chunks, create Gemini embeddings and store them in ChromaDB. |
| `GET` | `/api/documents` | Administrator Supabase session | List indexed documents and chunk counts. |
| `POST` | `/api/ask` | Public | Retrieve matching chunks and ask Gemini for a grounded answer with source references. |
| `POST` | `/api/retrieve` | Public | Return matching document chunks and sources without generating an answer. |

### Upload fields (`multipart/form-data`)

- `file` (required): PDF file, up to `MAX_PDF_MB` and `MAX_PDF_PAGES`.
- `document_name` (required): official document name.
- `scheme_name` (required): official scheme name.
- `official_source_url` (required): real `http(s)` official source URL.
- `source_title` (optional): source title. Uses `document_name` when empty.
- `verification_date` (optional): `YYYY-MM-DD`.
- `language` (optional): `en`, `ta` or `hi` (default `en`).

The upload rejects non-PDF files, bad PDF headers, encrypted files, files with
no extractable text, oversized uploads, duplicate PDFs, sample/demo/fictional
metadata and placeholder source URLs.

## Security

- `GEMINI_API_KEY` is read only from backend environment variables. It is sent
  only in the `x-goog-api-key` header. It never reaches the frontend.
- Upload and document-list endpoints require
  `Authorization: Bearer <Supabase access token>`. The backend checks the token
  with Supabase Auth, then reads the caller's own `profiles` row with the same
  token and existing RLS. The row must have `role = 'admin'`.
- No service role key is needed. No RLS policy or Supabase table is changed.
- Answers use only retrieved excerpts. If no documents are indexed, or no chunk
  passes the similarity limit, Gemini is not called and the API returns a clear
  "cannot verify" answer.
- Public AI endpoints `/api/ask` and `/api/retrieve` have a per-client-IP
  sliding-window rate limit. The default is 20 ask requests and 30 retrieve
  requests per 60 seconds. A blocked request returns HTTP 429 with a
  `Retry-After` header.
- On a public Render Web Service, set `TRUSTED_CLIENT_IP_HEADER=CF-Connecting-IP`.
  Render routes every public request through Render's Cloudflare edge, which
  sets and protects that header. The public `onrender.com` URL does not bypass
  that edge, and the app port is not directly reachable. The app ignores
  `X-Forwarded-For` because Render keeps client-supplied entries in it. Clear
  the trusted header if you move the app to another host or proxy topology.
- The assistant does not accept, submit or process government loan applications.

## Environment variables

Copy `backend/.env.example` to `backend/.env` and set real values on the backend
only. Never put these values in a `VITE_` variable.

```text
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_EMBEDDING_DIMENSIONS=768
SUPABASE_URL=
SUPABASE_ANON_KEY=
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:3000
CHROMA_DIR=./data/chroma
RAG_TOP_K=5
RAG_MIN_SIMILARITY=0.45
MAX_PDF_MB=15
MAX_PDF_PAGES=200
RATE_LIMIT_ASK_PER_MINUTE=20
RATE_LIMIT_RETRIEVE_PER_MINUTE=30
RATE_LIMIT_WINDOW_SECONDS=60
TRUSTED_CLIENT_IP_HEADER=
```

For local tests, `SUPABASE_URL` and `SUPABASE_ANON_KEY` can come from
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the root `.env.local`.
Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` explicitly on the deployed backend.

## Production deployment (Render)

The repository root has `render.yaml` for a Render Web Service:

- Runtime: Python 3.12, root directory `backend`.
- Plan: `0.5c-512mb` (512 MB RAM, the current ID for the legacy starter plan).
- One instance (`numInstances: 1`) with gunicorn `--workers 1 --threads 4 --timeout 120 --bind 0.0.0.0:$PORT "app:create_app()"`.
- Persistent disk: 1 GB mounted at `/var/data`; `CHROMA_DIR=/var/data/chroma`.
- Health check: `/api/health`.
- Allowed browser origins: `https://startupgrowth.freebuff.site` and
  `https://scheme-setu-bygd91-preview.freebuff.site`.
- `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY` use `sync: false`, so
  Render asks for them in the dashboard. They are not stored in `render.yaml`.

After Render creates the service, set the frontend `VITE_API_BASE_URL` to the
Render service URL, rebuild the frontend, and redeploy the site. Then sign in as
a Supabase administrator at `/admin/documents` before uploading approved PDFs.
Do not upload any documents until separately approved.

## Setup

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
# Set GEMINI_API_KEY and Supabase values in backend/.env.
.venv/bin/python run.py
```

The API runs at `http://127.0.0.1:5000` by default. In another terminal:

```bash
cd frontend
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:5000` for dev and preview. For a
separate backend URL, set `VITE_API_BASE_URL` at frontend build time.

The administrator page at `/admin/documents` uses these endpoints with the
signed-in Supabase session token. It shows upload progress, indexed documents,
chunk counts and availability to the AI assistant.

To allow an existing account to upload official documents, the project owner
must set its `profiles.role` to `admin` in Supabase (for example, with the
Supabase dashboard or SQL editor). Public sign-up still creates beneficiaries
only. Do not share the admin account.

## Tests

```bash
cd backend
.venv/bin/python -m unittest discover -s tests -v
```

The tests use a temporary ChromaDB folder, a clearly marked synthetic fixture
PDF and a local Gemini HTTP stub. They do not call the real Gemini API or use
real government scheme data. Real Gemini calls and verified official document
ingestion need a real `GEMINI_API_KEY` and approved official PDFs.

## Limitations

- Scanned image-only PDFs are rejected because OCR is not added yet.
- ChromaDB is stored on local disk at `CHROMA_DIR`. A deployed backend needs a
  persistent disk or a hosted vector database. The Render Blueprint mounts one
  at `/var/data`.
- The public AI rate limit is in memory per process and per client IP. It resets
  when the process restarts, and multiple instances do not share it. Use one
  Render instance or add a shared store before scaling out.
- On a public Render Web Service, set `TRUSTED_CLIENT_IP_HEADER=CF-Connecting-IP`
  so the rate limit uses the real client IP that Render's Cloudflare edge sets.
  Keep it empty locally or on any other host until you verify that host's proxy
  behavior. Do not use `X-Forwarded-For`; clients can supply its first entries.
- The other planned catalogue endpoints (`/api/schemes`, `/api/partners` and
  so on) are not implemented. Scheme and partner reads use Supabase directly.
