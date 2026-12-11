export interface RegionDetail {
  region_code: "UK" | "US_EAST_CENTRAL" | "US_WEST" | "AUSTRALIA" | string;
  label: string;
  pkt_window: string;
  target_local_window: string;
  local_time: string;
  mode: "LIVE_ACTIVE" | "BACKGROUND_AUTO" | string;
  is_active: boolean;
}

export interface RoutingStatus {
  pkt_time: string;
  pkt_hour_24: number;
  simulated: boolean;
  in_working_window: boolean;
  routing_state: string;
  active_regions: string[];
  regions: RegionDetail[];
}

export interface DashboardOverview {
  routing: RoutingStatus;
  active_campaign: {
    id: number;
    name: string;
    reply_mode: "DRAFT" | "AUTO";
    working_window: string;
    countries: string[];
    target_audiences: string[];
  } | null;
  kpis: {
    total_leads: number;
    audited_leads: number;
    queued_pending: number;
    sent_outreach: number;
    pending_drafts: number;
    open_conversations: number;
    paid_orders: number;
    setup_revenue_usd: number;
    mrr_usd: number;
    order_emails_sent: number;
  };
  queue_by_region: Record<string, { pending: number; sent: number }>;
  australia_overnight_digest: {
    total_au_leads: number;
    au_queued_for_4am_pkt: number;
    au_dispatched_overnight: number;
    note: string;
  };
}

export interface Campaign {
  id: number;
  name: string;
  target_audiences: string[];
  countries: string[];
  working_window_start: string;
  working_window_end: string;
  timezone: string;
  reply_mode: "DRAFT" | "AUTO";
  daily_limit: number;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  slug: string;
  code: "EXAM" | "SMS";
  name: string;
  tagline: string;
  setup_price_usd: number;
  monthly_price_usd: number;
  offer_summary: string;
  features: string[];
  demo_url: string;
  checkout_url: string;
  is_active: boolean;
}

export interface KnowledgeDoc {
  id: number;
  product_id: number;
  title: string;
  category: string;
  content: string;
  created_at: string;
}

export interface Lead {
  id: number;
  campaign_id: number | null;
  institute_name: string;
  institute_type: string;
  is_government: boolean;
  country: string;
  region_slot: string;
  city: string;
  website: string;
  contact_name: string;
  contact_role: string;
  contact_email: string;
  status: string;
  product_fit: "EXAM" | "SMS" | null;
  confidence_score: number | null;
  detected_pain_point: string | null;
  audit_signals: Record<string, unknown>;
  opted_out: boolean;
  created_at: string;
}

export interface MessageItem {
  id: number;
  conversation_id: number;
  direction: "OUTBOUND" | "INBOUND";
  subject: string;
  body: string;
  approval_status: "SENT" | "DRAFT_PENDING" | "APPROVED_SENT" | "REJECTED";
  kb_sources: Array<{ id: number; title: string; category: string }>;
  guardrails_checked: Record<string, boolean | string>;
  created_at: string;
}

export interface ConversationSummary {
  id: number;
  lead_id: number;
  product_code: string;
  status: string;
  summary: string;
  updated_at: string;
  lead: Lead;
  latest_message: MessageItem | null;
  has_pending_draft: boolean;
}

export interface ConversationDetail {
  id: number;
  lead_id: number;
  product_code: string;
  status: string;
  summary: string;
  updated_at: string;
  lead: Lead;
  messages: MessageItem[];
}

export interface OrderItem {
  id: number;
  order_code: string;
  lead_id: number | null;
  product_id: number;
  product_name: string;
  product_code: string;
  institute_name: string;
  city: string;
  country: string;
  decision_maker_name: string;
  decision_maker_email: string;
  desired_subdomain: string;
  student_count: number;
  setup_amount_usd: number;
  monthly_amount_usd: number;
  payment_provider: string;
  payment_status: string;
  subscription_status: string;
  uploaded_files: Array<{ filename: string; stored_name: string; url: string }>;
  conversation_summary: string;
  provisioned: boolean;
  provisioned_url: string | null;
  provisioned_credentials: {
    admin_email?: string;
    temporary_password?: string;
    tenant_id?: string;
    migrated_files?: string[];
  } | null;
  created_at: string;
}

export interface EmailLogItem {
  id: number;
  order_id: number | null;
  to_email: string;
  subject: string;
  body_text: string;
  body_html: string;
  provider: string;
  status: string;
  created_at: string;
}
