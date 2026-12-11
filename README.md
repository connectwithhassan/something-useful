# Autonomous EdTech & IT Sales Engine

Full-stack MVP implementation of the 5-module **Autonomous EdTech & IT Sales Engine** defined in [something useful.md](./something%20useful.md):

1. **Dynamic Campaign & Audience Input Panel (`/campaigns`)** — Configure target niches (Private Schools, Tuition Centers, Test-Prep Academies, or custom B2B niches), target countries (UK, USA, Australia), 6:00 PM – 10:00 PM PKT window, Draft vs Auto-Pilot reply mode, product offer pricing, and RAG Knowledge Base articles.
2. **PKT Timezone & Geo-Routing Engine (`/`)** — Syncs **6:00 PM – 10:00 PM PKT** (plus **4:00 AM – 7:00 AM PKT Australia Auto-Queue**) with live UK, USA East/Central, USA West Coast, and Australia school admin slots. Includes a PKT Time Simulator and scheduler tick trigger.
3. **Lead Scraper & AI Product-Matcher (`/leads`)** — Excludes government/state schools, audits institute websites (Outscraper + Firecrawl + OpenAI `gpt-4o-mini` adapters with deterministic local sandbox fallback), and tags `product_fit: "EXAM" | "SMS"` with detected pain points.
4. **AI Sales Closer (`/inbox`)** — RAG agent backed by Product Knowledge Base with strict guardrails (locked pilot pricing, zero-login demo links, 6–10 PM PKT Calendly escalation for $2,000+ custom ERPs/calls, and UK GDPR / US CAN-SPAM / Australian Spam Act 1-click opt-out). Supports Week 7 Draft Approval and Week 8 Auto-Pilot modes.
5. **Checkout Portal & Order-to-Email Dispatcher (`/checkout/[slug]`, `/orders`, `/demo/*`)** — Branded school checkout with file upload (Logo + Student Excel/Exam PDFs), Paddle/Lemon Squeezy webhook support, exact `[NEW ORDER CONFIRMED]` Deal Email generation, and 1-Click Workspace Provisioning.

---

## Local Quick Start (Zero-Config Sandbox Mode)

All external APIs work out-of-the-box in local sandbox mode without requiring paid API keys upfront. Copy `.env.example` to `.env` when ready to plug in production keys.

### 1. Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend
.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Run backend tests:

```powershell
backend\.venv\Scripts\pytest.exe backend\tests\test_engine.py -v
```

### 2. Start the Next.js Frontend (`http://localhost:3000`)

```powershell
cd frontend
npm run dev
```

### Key Routes
- **Admin Command Center & PKT Geo-Router:** `http://localhost:3000/`
- **Campaigns & Knowledge Base Studio:** `http://localhost:3000/campaigns`
- **Lead Scraper & AI Product-Matcher:** `http://localhost:3000/leads`
- **AI Sales Closer Inbox (Draft Mode / Auto):** `http://localhost:3000/inbox`
- **Orders & Automated Deal Emails:** `http://localhost:3000/orders`
- **Public Checkout Portal:** `http://localhost:3000/checkout/school-management-system`
- **Zero-Login Instant Demos:**
  - `http://localhost:3000/demo/exam-platform`
  - `http://localhost:3000/demo/school-management`

## Production Deployment Notes
- **Database:** Run `supabase/schema.sql` on Supabase PostgreSQL (`pgvector` enabled) and set `DATABASE_URL` in `.env`.
- **Live Integrations:** Fill in `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `OUTSCRAPER_API_KEY`, `FIRECRAWL_API_KEY`, `SMARTLEAD_API_KEY`, `RESEND_API_KEY`, `ORDER_ALERT_EMAIL`, and `PADDLE_WEBHOOK_SECRET` in `.env`.
