# StartupGrowth — Empowering Entrepreneurs Through Opportunities

StartupGrowth is an AI-driven government scheme matching platform for
marginalized entrepreneurs. It helps eligible beneficiaries discover government
supported concessional financial assistance, check sample eligibility, compare
repayment options, locate channel partners and get scheme assistance guidance in
one place.

StartupGrowth does not accept or process official government loan applications.
It gives scheme information and guidance only. Users apply through the official
government portal or an authorized channel partner.

## Current status: phase 3 RAG assistant backend added

Connected to the existing Supabase project `ai-scheme-matching`:

- **Beneficiary authentication** uses Supabase Auth: registration, login,
  logout, forgot password and session persistence.
- **Profile page** reads and updates the signed-in user's own row in
  `public.profiles`.
- **Scheme discovery** (`/schemes` and `/beneficiary/schemes`) reads active
  rows from `public.schemes` and their rules from `public.eligibility_rules`.
- **Eligibility and recommended scheme pages** use the stored scheme records,
  `eligibility_rules.rule_config` values and `schemes.required_documents`.
- **Channel Partner Locator and Get Scheme Assistance** read active, verified
  rows from `public.channel_partners` and active schemes from `public.schemes`.
- **Loading, empty and error states** are shown on the connected pages, with a
  retry action for failed database reads.
- **Beneficiary routes** (`/beneficiary/*`) need a signed-in Supabase session.
  Public scheme pages stay open without an account.
- **"Remember me"** keeps the session in browser storage. Without it, the
  session stays in the current tab. Supabase refreshes the session token.
- **Public sign-up creates beneficiary accounts only.** The database trigger
  sets `role = 'beneficiary'`. No role is sent from the browser.
- **Authorization** is enforced by database RLS policies. The frontend guard
  checks only for a valid Supabase session. It never trusts a role value from
  the browser.

Phase 3 adds a Flask RAG backend in `backend/`:

- **Official PDF ingestion**: an administrator uploads an official scheme PDF
  with its scheme name and official source URL. The backend validates the
  file, extracts and cleans text, splits it into chunks, creates Gemini
  embeddings and stores them in ChromaDB.
- **Grounded answers**: `/api/ask` retrieves matching chunks and sends only
  those excerpts to Gemini. The answer shows document names, page numbers and
  official source links. If no official document covers the question, the
  assistant says the information cannot be verified.
- **Languages**: the assistant accepts questions and replies in English,
  Tamil and Hindi.
- **Admin protection**: upload endpoints need a signed-in Supabase user whose
  `profiles.role` is `admin`. Existing Supabase Auth and RLS policies are not
  changed. No database migration was needed in Phase 3.
- **Admin Document Management UI**: `/admin/documents` is an administrator-only
  page. It checks the signed-in user's own `profiles.role`, gets the current
  Supabase session token and sends it as a Bearer token to `/api/documents`
  and `/api/documents/upload`. It shows upload progress, success and error
  messages, indexed chunk counts and which documents are available to the AI
  assistant. Other `/admin/*` pages stay local demo previews.
- **AI Scheme Assistant UI**: `/ask-ai` and `/beneficiary/ai-assistant` use the
  API. Loading, error, source and status states are shown. Sample scheme
  records are never used as AI knowledge.
- **Gemini configuration**: the backend has `GEMINI_API_KEY` in `backend/.env`
  (not in frontend code). Real embedding and answer-generation requests were
  tested separately. No official scheme PDF is indexed yet, so real `/api/ask`
  answers still need official documents.

Sample data and remaining work:

- **Sample records are clearly labelled.** Seeded scheme, eligibility rule and
  partner rows are fictional preview data. Their names contain "Sample" and
  the UI marks them "not verified". `official_source_url` is null until a
  verified official source is added. No official government scheme detail is
  invented.
- **The `documents` table is not connected to scheme pages.** It links to
  `applications.application_id` and stores uploaded application files. Scheme
  document checklists come from `schemes.required_documents`.
- **The `applications` table is inspected but not connected.** Its policies
  allow a signed-in user to create a `draft` row and view their own rows.
  Application tracking is intentionally not reintroduced.
- **Admin pages**: `/admin/documents` is connected to the Flask RAG backend
  and requires an administrator sign-in. The other `/admin/*` pages remain
  local demo previews. Their reads and writes still need admin sign-in, the
  existing `is_admin()` policies and a secure write path.
- **Email confirmation is ON** in Supabase (`mailer_autoconfirm=false`). Set up
  custom SMTP in Supabase for reliable confirmation and password reset emails.
- **The Flask RAG API is implemented in `backend/`.** Production deployment is
  prepared with `render.yaml` (gunicorn, persistent disk at `/var/data`, secret
  environment variables and health check). It is not deployed yet, and no
  official documents are uploaded yet. In local dev and preview, Vite proxies
  `/api` to the Flask app. A deployed frontend needs `VITE_API_BASE_URL`.
- **AI Scheme Assistant** (`/ask-ai` and `/beneficiary/ai-assistant`) calls
  `/api/ask`. Answers come only from official scheme PDFs uploaded by an
  administrator. Sample scheme records are not AI knowledge.
- **Real RAG answers with official documents are not verified yet** because
  no verified official PDF is indexed. The Gemini key is configured on the
  backend and separate real embedding and answer-generation requests passed.
  Automated tests use a local Gemini stub. See "Phase 3 RAG assistant setup"
  below.

## Supabase setup

### Environment variables

The frontend reads these variables at build time:

- `VITE_SUPABASE_URL` — the project URL.
- `VITE_SUPABASE_ANON_KEY` — the publishable (anon) key.
- `VITE_API_BASE_URL` — optional Flask API origin. Leave empty to use the Vite
  `/api` proxy. Never put a Gemini key in a `VITE_` variable.

Set the values in the project secret settings. Freebuff writes them to the
root `.env.local` file. Vite loads that file with `envDir: '..'` in
`frontend/vite.config.js`. See `frontend/.env.example` for the names only.
Do not hardcode credentials. Never put a service role key in frontend code.

### Database inspection and security

The tables and RLS policies were inspected before any change:

- Tables in `public`: `applications`, `channel_partners`, `documents`,
  `eligibility_rules`, `profiles`, `schemes`. All have RLS enabled.
- No table or record was dropped, recreated or deleted. The `applications`
  table and its policies are untouched.
- `public.profiles` columns: `id`, `full_name`, `phone`, `state`, `district`,
  `role`, `created_at`.
- Trigger `on_auth_user_created` runs `public.handle_new_user()` after a new
  auth user is added. It creates the profile row with `full_name` and `phone`
  from sign-up metadata and sets `role = 'beneficiary'`.
- RLS policies on `profiles`: users can view their own row (admins can view
  all rows); beneficiaries can update their own row only while
  `role = 'beneficiary'`. There is no insert or delete policy for users.
- Migration `grant_authenticated_profile_access` adds the missing table
  privileges needed by the existing policies:
  `GRANT SELECT ON public.profiles TO authenticated` and
  `GRANT UPDATE (full_name, phone, state, district) ON public.profiles TO authenticated`.
  No RLS policy was changed or weakened. Users cannot change `role`,
  `email`, `id` or another user's row.
- Phase 2 added only the read privileges required by existing policies:
  `GRANT SELECT ON public.schemes TO anon, authenticated`,
  `GRANT SELECT ON public.eligibility_rules TO anon, authenticated`,
  `GRANT SELECT ON public.channel_partners TO anon, authenticated` and
  `GRANT EXECUTE ON FUNCTION public.is_admin() TO anon` (authenticated already
  had execute). No RLS policy was changed or weakened. `documents` and
  `applications` still have no table privilege for `anon`.
- The frontend sends only `full_name`, `phone`, `state` and `district` in an
  update. Email comes from the signed-in auth user. The `role` column is
  display-only and is never used for access.

### Auth settings to check in Supabase

- **Redirect URLs** (Authentication → URL Configuration): add `<origin>/login`
  for email confirmation and `<origin>/reset-password` for password reset, for
  each origin in use (local dev, preview and production).
- **Confirmation email**: with email confirmation on, a new user sees a
  "check your email" message and cannot log in until the address is confirmed.
- **Recovery link**: Supabase sends the user to `/reset-password`. If the link
  lands on the Site URL instead, the app moves the user to `/reset-password`
  when Supabase sends the `PASSWORD_RECOVERY` event.

## Design

- Palette: Burgundy `#722F37`, Rose `#B76E79`, Cream `#F8F1E7`, White `#FFFFFF`,
  Dark Burgundy `#4A1F27`.
- Fonts: Manrope for headings and DM Sans for body text, bundled locally.
- Sticky two-level header, responsive mobile menu, dark/light theme toggle,
  larger-text accessibility option, voice guide and skip link.
- Light mode is the default. Theme, language and text size are saved in browser
  local storage.
- Language selector translates navigation and account labels only. Full page
  translation is planned.

## Implemented routes

| Route | Page |
| --- | --- |
| `/` | Home: hero, categories, AI matching card, trust, how it works, about, footer |
| `/schemes` | All Government Schemes with search, filters, sort and details |
| `/emi-calculator` | Loan & EMI Calculator with sliders and comparison |
| `/partners` | Channel Partner Locator with filters and illustrative map |
| `/assistance` | Get Scheme Assistance: matched scheme, relevant channel partner details and approach guidance |
| `/ask-ai` | AI Scheme Assistant: RAG answers from official documents only |
| `/login` | Beneficiary login with Supabase Auth, "Remember me" and forgot password |
| `/register` | Beneficiary registration with Supabase Auth (no admin sign-up) |
| `/reset-password` | Set a new password from a reset link |
| `/beneficiary` | Beneficiary overview (requires sign-in) |
| `/beneficiary/profile` | My Profile: signed-in user's `profiles` row |
| `/beneficiary/recommended` | Recommended Schemes (rule-based demo matcher) |
| `/beneficiary/schemes` | Find Government Schemes |
| `/beneficiary/eligibility` | Eligibility Checker |
| `/beneficiary/assistance` | Get Scheme Assistance (beneficiary workspace) |
| `/beneficiary/repayment` | Repayment Calculator |
| `/beneficiary/partners` | Channel Partners |
| `/beneficiary/ai-assistant` | AI Scheme Assistant |
| `/admin` | Admin Overview (demo preview) |
| `/admin/schemes` | Manage Government Schemes (local add/edit demo) |
| `/admin/eligibility-rules` | Manage Eligibility Rules (local add/edit demo) |
| `/admin/partners` | Manage Channel Partners (local add/edit demo) |
| `/admin/applications` | Manage sample application records (demo) |
| `/admin/applications/:applicationId` | Sample application details and status controls (demo) |
| `/admin/documents` | Admin Document Management: real PDF upload and indexed document list (administrator sign-in required) |
| `/admin/sources` | Verified Sources Management (demo) |
| `*` | Not-found page |

Floating StartupGrowth AI chat is available on public and dashboard pages. It
uses the same `/api/ask` endpoint as the AI Scheme Assistant page. Chat history
stays in memory for the current page session.

## Technology stack

| Layer | Tools used |
| --- | --- |
| Frontend | React, Vite, HTML, CSS, JavaScript, reusable responsive components |
| Backend | Python Flask RAG API in `backend/` |
| Data and auth | Supabase Authentication, PostgreSQL and Storage |
| AI and RAG | Flask, ChromaDB, Gemini API (embeddings and answers); LangChain and Sentence Transformers are not used in Phase 3 |
| Version control | GitHub |

Frontend and backend stay separate. No API key or service-role credential is
placed in frontend code. Keys belong in backend environment variables.

## Phase 3 RAG assistant setup

1. Create `backend/.env` from `backend/.env.example` and set real values on the
   backend only: `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the
   publishable anon key is sufficient). Never put `GEMINI_API_KEY` in a `VITE_`
   variable or in frontend files.
2. Choose an existing account as administrator. In Supabase, set
   `profiles.role = 'admin'` for that account only. Public sign-up still creates
   beneficiaries only. No RLS policy change is needed.
3. Start the Flask API. Upload only verified official scheme PDFs with a
   Supabase administrator access token:

   ```bash
   curl -X POST http://127.0.0.1:5000/api/documents/upload \
     -H "Authorization: Bearer <admin-access-token>" \
     -F "file=@official-guidelines.pdf" \
     -F "document_name=<official-document-name>" \
     -F "scheme_name=<official-scheme-name>" \
     -F "official_source_url=<official-source-url>" \
     -F "verification_date=YYYY-MM-DD"
   ```

4. The upload API rejects sample, demo or fictional metadata, placeholder URLs,
   non-PDF files, encrypted files and files without extractable text. Scanned
   image-only PDFs need OCR, which is not added yet.
5. Start the frontend. Dev and preview proxy `/api` to `http://127.0.0.1:5000`.
   For a separate backend deployment, set `VITE_API_BASE_URL` at build time and
   run Flask with a persistent disk for `CHROMA_DIR`.
6. Real Gemini calls are only verified after a real `GEMINI_API_KEY` and approved
   official PDFs are configured. Check `GET /api/health` before use.

## Production deployment readiness

The current site host serves static frontend files only. It cannot run Flask or
keep a persistent ChromaDB disk. The backend therefore needs a separate service.

- `render.yaml` at the repository root defines a Render Web Service named
  `startupgrowth-api` in the Singapore region.
- The service runs one gunicorn worker with four threads and has a 1 GB
  persistent disk mounted at `/var/data`.
- `CHROMA_DIR` is `/var/data/chroma`, so uploaded vectors survive restarts and
  deploys.
- `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY` are declared with
  `sync: false`. Enter their values in the Render Dashboard. Never commit them.
- `FRONTEND_ORIGINS` allows `https://startupgrowth.freebuff.site` and
  `https://scheme-setu-bygd91-preview.freebuff.site`.
- The public AI endpoints `/api/ask` and `/api/retrieve` have per-IP rate limits
  (default 20 ask and 30 retrieve requests per 60 seconds).

After the backend is deployed and Render shows its URL:

1. Check `GET <backend-url>/api/health`. It should return `status: needs_documents`
   with `gemini_configured: true` before any document is uploaded.
2. Set `VITE_API_BASE_URL` to the backend HTTPS origin in the project secret
   settings (root `.env.local` locally), then rebuild and redeploy the frontend.
3. Confirm the Supabase administrator sign-in works on `/admin/documents`.
4. Upload the approved official PDFs only after separate approval.

See `DEPLOYMENT_READINESS_REPORT.md` for the full status, tests and manual steps.

## Run locally

Backend (requires Python 3.12 or newer):

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
# Set the backend values in backend/.env.
.venv/bin/python run.py
```

Backend tests (use a local Gemini stub, not the real Gemini API):

```bash
cd backend
.venv/bin/python -m unittest discover -s tests -v
```

Frontend:

```bash
cd frontend
npm ci
npm run dev
```

The Supabase values come from the project secret settings (root `.env.local`).
For a manual local copy, use `frontend/.env.example` as a name reference.

Production build check:

```bash
cd frontend
npm run build
```

## Project structure

```text
.
├── frontend/                  # React + Vite app
│   ├── src/
│   │   ├── components/        # layout, home, schemes, finance, partners,
│   │   │                      # ai, auth, dashboard, brand
│   │   ├── context/           # theme, language, text size, chat, auth state
│   │   ├── data/              # demo data, translations, AI copy, nav
│   │   ├── hooks/             # data, AI health and page title hooks
│   │   ├── lib/               # Supabase browser client and AI API client
│   │   ├── pages/             # public, beneficiary and admin pages
│   │   ├── styles/            # tokens, base, layout, components, theme
│   │   ├── utils/             # EMI, matching, validation, formatting
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── index.html
├── backend/                   # Flask RAG API: app, services, tests, README
├── deploy/worker.js           # Worker that serves the built SPA
├── deploy.json                # Sites manifest
├── site.json                  # Sites site and URL record
└── README.md
```

## Backend API (Flask)

```text
GET  /api/health                  Service status and index counts
POST /api/documents/upload        Admin only: validate PDF, chunk, embed and index
GET  /api/documents               Admin only: list indexed official documents
POST /api/ask                     RAG answer with source references (rate limited)
POST /api/retrieve                Return relevant indexed document chunks (rate limited)
```

A rate-limited public AI request returns HTTP 429 with error code `rate_limited`
and a `Retry-After` header.

Other planned catalogue endpoints (`/api/schemes`, `/api/eligibility/check`,
`/api/repayment/estimate`, `/api/partners`) are not implemented. Scheme and
partner reads use the Supabase JavaScript client directly.

## Content and verification rules

- Show actual scheme amounts, rates, rules and partner details only after
  verification from official sources.
- Keep "Information not verified yet." for unverified official sources.
- Never present illustrative EMI values as government scheme rates.
- Do not claim that StartupGrowth accepts or processes official government loan
  applications.
- Do not collect Aadhaar numbers, bank credentials or real identity documents in
  the preview forms.
- Admin access is controlled by the database. Public admin sign-up is not
  offered.
