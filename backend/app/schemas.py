from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field


class CampaignOut(BaseModel):
    id: int
    name: str
    target_audiences: list[str]
    countries: list[str]
    working_window_start: str
    working_window_end: str
    timezone: str
    reply_mode: Literal["DRAFT", "AUTO"]
    daily_limit: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CampaignCreate(BaseModel):
    name: str
    target_audiences: list[str] = [
        "Private Schools",
        "Tuition Centers",
        "Test-Prep Academies",
    ]
    countries: list[str] = ["UK", "USA", "Australia"]
    working_window_start: str = "18:00"
    working_window_end: str = "22:00"
    timezone: str = "Asia/Karachi"
    reply_mode: Literal["DRAFT", "AUTO"] = "DRAFT"
    daily_limit: int = 180


class CampaignUpdate(BaseModel):
    name: str | None = None
    target_audiences: list[str] | None = None
    countries: list[str] | None = None
    working_window_start: str | None = None
    working_window_end: str | None = None
    reply_mode: Literal["DRAFT", "AUTO"] | None = None
    daily_limit: int | None = None
    is_active: bool | None = None


class ProductOut(BaseModel):
    id: int
    slug: str
    code: str
    name: str
    tagline: str
    setup_price_usd: int
    monthly_price_usd: int
    offer_summary: str
    features: list[str]
    demo_url: str
    checkout_url: str
    is_active: bool

    model_config = {"from_attributes": True}


class ProductUpdate(BaseModel):
    name: str | None = None
    tagline: str | None = None
    setup_price_usd: int | None = None
    monthly_price_usd: int | None = None
    offer_summary: str | None = None
    features: list[str] | None = None
    demo_url: str | None = None
    checkout_url: str | None = None
    is_active: bool | None = None


class KnowledgeDocOut(BaseModel):
    id: int
    product_id: int
    title: str
    category: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeDocCreate(BaseModel):
    product_id: int
    title: str
    category: str = "General"
    content: str


class LeadOut(BaseModel):
    id: int
    campaign_id: int | None
    institute_name: str
    institute_type: str
    is_government: bool
    country: str
    region_slot: str
    city: str
    website: str
    contact_name: str
    contact_role: str
    contact_email: str
    status: str
    product_fit: str | None
    confidence_score: float | None
    detected_pain_point: str | None
    audit_signals: dict[str, Any]
    opted_out: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ScrapeRequest(BaseModel):
    countries: list[str] = ["UK", "USA", "Australia"]
    audiences: list[str] = [
        "Private Schools",
        "Tuition Centers",
        "Test-Prep Academies",
    ]
    limit: int = Field(default=6, ge=1, le=25)
    auto_audit: bool = True


class ScrapeResponse(BaseModel):
    added_count: int
    filtered_government_count: int
    leads: list[LeadOut]


class MessageOut(BaseModel):
    id: int
    conversation_id: int
    direction: str
    subject: str
    body: str
    approval_status: str
    kb_sources: list[dict[str, Any]]
    guardrails_checked: dict[str, Any]
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationSummaryOut(BaseModel):
    id: int
    lead_id: int
    product_code: str
    status: str
    summary: str
    updated_at: datetime
    lead: LeadOut
    latest_message: MessageOut | None = None
    has_pending_draft: bool = False


class ConversationDetailOut(BaseModel):
    id: int
    lead_id: int
    product_code: str
    status: str
    summary: str
    updated_at: datetime
    lead: LeadOut
    messages: list[MessageOut]


class SimulateReplyRequest(BaseModel):
    reply_text: str
    subject: str | None = None


class ApproveMessageRequest(BaseModel):
    edited_body: str | None = None


class OrderOut(BaseModel):
    id: int
    order_code: str
    lead_id: int | None
    product_id: int
    product_name: str = ""
    product_code: str = ""
    institute_name: str
    city: str
    country: str
    decision_maker_name: str
    decision_maker_email: str
    desired_subdomain: str
    student_count: int
    setup_amount_usd: int
    monthly_amount_usd: int
    payment_provider: str
    payment_status: str
    subscription_status: str
    uploaded_files: list[dict[str, Any]]
    conversation_summary: str
    provisioned: bool
    provisioned_url: str | None
    provisioned_credentials: dict[str, Any] | None
    created_at: datetime


class EmailLogOut(BaseModel):
    id: int
    order_id: int | None
    to_email: str
    subject: str
    body_text: str
    body_html: str
    provider: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class RouterTickRequest(BaseModel):
    simulated_pkt_hour: float | None = Field(default=None, ge=0.0, lt=24.0)


class PaddleWebhookPayload(BaseModel):
    event_type: str = "transaction.completed"
    order_code: str | None = None
    product_slug: str = "school-management-system"
    lead_id: int | None = None
    institute_name: str
    city: str = ""
    country: str = "UK"
    decision_maker_name: str
    decision_maker_email: str
    desired_subdomain: str = "portal.school.edu"
    student_count: int = 180
    payment_provider: str = "Paddle"
    conversation_summary: str = ""


class InboundEmailWebhookPayload(BaseModel):
    from_email: str
    subject: str = "Re: Quick question"
    body: str
