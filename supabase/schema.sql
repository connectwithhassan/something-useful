-- Autonomous EdTech & IT Sales Engine — Production Supabase (PostgreSQL + pgvector) Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

CREATE TABLE IF NOT EXISTS campaigns (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    target_audiences JSONB NOT NULL DEFAULT '["Private Schools", "Tuition Centers", "Test-Prep Academies"]'::jsonb,
    countries JSONB NOT NULL DEFAULT '["UK", "USA", "Australia"]'::jsonb,
    working_window_start TEXT NOT NULL DEFAULT '18:00',
    working_window_end TEXT NOT NULL DEFAULT '22:00',
    timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
    reply_mode TEXT NOT NULL DEFAULT 'DRAFT' CHECK (reply_mode IN ('DRAFT', 'AUTO')),
    daily_limit INTEGER NOT NULL DEFAULT 180,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE CHECK (code IN ('EXAM', 'SMS')),
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    setup_price_usd INTEGER NOT NULL,
    monthly_price_usd INTEGER NOT NULL,
    offer_summary TEXT NOT NULL,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    demo_url TEXT NOT NULL,
    checkout_url TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS knowledge_docs (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    content TEXT NOT NULL,
    embedding vector(1536),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
    id SERIAL PRIMARY KEY,
    campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL,
    institute_name TEXT NOT NULL,
    institute_type TEXT NOT NULL,
    is_government BOOLEAN NOT NULL DEFAULT FALSE,
    country TEXT NOT NULL CHECK (country IN ('UK', 'USA', 'Australia')),
    region_slot TEXT NOT NULL CHECK (region_slot IN ('UK', 'US_EAST_CENTRAL', 'US_WEST', 'AUSTRALIA')),
    city TEXT NOT NULL,
    website TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_role TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SCRAPED',
    product_fit TEXT CHECK (product_fit IN ('EXAM', 'SMS')),
    confidence_score DOUBLE PRECISION,
    detected_pain_point TEXT,
    audit_signals JSONB NOT NULL DEFAULT '{}'::jsonb,
    opted_out BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outbound_queue (
    id SERIAL PRIMARY KEY,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    target_region TEXT NOT NULL,
    scheduled_pkt_window TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'CANCELLED')),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    product_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    summary TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('OUTBOUND', 'INBOUND')),
    subject TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    approval_status TEXT NOT NULL DEFAULT 'SENT',
    kb_sources JSONB NOT NULL DEFAULT '[]'::jsonb,
    guardrails_checked JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_code TEXT NOT NULL UNIQUE,
    lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
    product_id INTEGER NOT NULL REFERENCES products(id),
    institute_name TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL,
    decision_maker_name TEXT NOT NULL,
    decision_maker_email TEXT NOT NULL,
    desired_subdomain TEXT NOT NULL,
    student_count INTEGER NOT NULL DEFAULT 150,
    setup_amount_usd INTEGER NOT NULL,
    monthly_amount_usd INTEGER NOT NULL,
    payment_provider TEXT NOT NULL DEFAULT 'Paddle',
    payment_status TEXT NOT NULL DEFAULT 'PENDING',
    subscription_status TEXT NOT NULL DEFAULT 'INACTIVE',
    uploaded_files JSONB NOT NULL DEFAULT '[]'::jsonb,
    conversation_summary TEXT NOT NULL DEFAULT '',
    provisioned BOOLEAN NOT NULL DEFAULT FALSE,
    provisioned_url TEXT,
    provisioned_credentials JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_logs (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_text TEXT NOT NULL,
    body_html TEXT NOT NULL DEFAULT '',
    provider TEXT NOT NULL DEFAULT 'Sandbox',
    status TEXT NOT NULL DEFAULT 'SENT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_country_status ON leads(country, status);
CREATE INDEX IF NOT EXISTS idx_outbound_queue_region_status ON outbound_queue(target_region, status);
CREATE INDEX IF NOT EXISTS idx_knowledge_docs_product ON knowledge_docs(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
