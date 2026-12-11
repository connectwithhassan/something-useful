from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    target_audiences = Column(
        JSON,
        nullable=False,
        default=lambda: ["Private Schools", "Tuition Centers", "Test-Prep Academies"],
    )
    countries = Column(
        JSON, nullable=False, default=lambda: ["UK", "USA", "Australia"]
    )
    working_window_start = Column(String(10), nullable=False, default="18:00")
    working_window_end = Column(String(10), nullable=False, default="22:00")
    timezone = Column(String(64), nullable=False, default="Asia/Karachi")
    reply_mode = Column(String(20), nullable=False, default="DRAFT")
    daily_limit = Column(Integer, nullable=False, default=180)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    leads = relationship("Lead", back_populates="campaign")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    tagline = Column(String(300), nullable=False)
    setup_price_usd = Column(Integer, nullable=False)
    monthly_price_usd = Column(Integer, nullable=False)
    offer_summary = Column(Text, nullable=False)
    features = Column(JSON, nullable=False, default=list)
    demo_url = Column(String(300), nullable=False)
    checkout_url = Column(String(300), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)

    knowledge_docs = relationship(
        "KnowledgeDoc", back_populates="product", cascade="all, delete-orphan"
    )
    orders = relationship("Order", back_populates="product")


class KnowledgeDoc(Base):
    __tablename__ = "knowledge_docs"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(
        Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    title = Column(String(250), nullable=False)
    category = Column(String(100), nullable=False, default="General")
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    product = relationship("Product", back_populates="knowledge_docs")


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(
        Integer, ForeignKey("campaigns.id", ondelete="SET NULL"), nullable=True
    )
    institute_name = Column(String(250), nullable=False)
    institute_type = Column(String(120), nullable=False)
    is_government = Column(Boolean, nullable=False, default=False)
    country = Column(String(40), nullable=False, index=True)
    region_slot = Column(String(40), nullable=False, index=True)
    city = Column(String(120), nullable=False)
    website = Column(String(300), nullable=False)
    contact_name = Column(String(150), nullable=False)
    contact_role = Column(String(120), nullable=False)
    contact_email = Column(String(200), nullable=False)
    status = Column(String(40), nullable=False, default="SCRAPED", index=True)
    product_fit = Column(String(20), nullable=True)
    confidence_score = Column(Float, nullable=True)
    detected_pain_point = Column(Text, nullable=True)
    audit_signals = Column(JSON, nullable=False, default=dict)
    opted_out = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    campaign = relationship("Campaign", back_populates="leads")
    queue_items = relationship(
        "OutboundQueue", back_populates="lead", cascade="all, delete-orphan"
    )
    conversations = relationship(
        "Conversation", back_populates="lead", cascade="all, delete-orphan"
    )


class OutboundQueue(Base):
    __tablename__ = "outbound_queue"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(
        Integer, ForeignKey("leads.id", ondelete="CASCADE"), nullable=False
    )
    target_region = Column(String(40), nullable=False, index=True)
    scheduled_pkt_window = Column(String(100), nullable=False)
    subject = Column(String(300), nullable=False)
    body = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="PENDING", index=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    lead = relationship("Lead", back_populates="queue_items")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(
        Integer, ForeignKey("leads.id", ondelete="CASCADE"), nullable=False
    )
    product_code = Column(String(20), nullable=False)
    status = Column(String(40), nullable=False, default="OPEN", index=True)
    summary = Column(Text, nullable=False, default="")
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    lead = relationship("Lead", back_populates="conversations")
    messages = relationship(
        "Message",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="Message.created_at",
    )


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(
        Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False
    )
    direction = Column(String(20), nullable=False)
    subject = Column(String(300), nullable=False, default="")
    body = Column(Text, nullable=False)
    approval_status = Column(String(30), nullable=False, default="SENT")
    kb_sources = Column(JSON, nullable=False, default=list)
    guardrails_checked = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(60), unique=True, nullable=False, index=True)
    lead_id = Column(
        Integer, ForeignKey("leads.id", ondelete="SET NULL"), nullable=True
    )
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    institute_name = Column(String(250), nullable=False)
    city = Column(String(120), nullable=False, default="")
    country = Column(String(40), nullable=False)
    decision_maker_name = Column(String(150), nullable=False)
    decision_maker_email = Column(String(200), nullable=False)
    desired_subdomain = Column(String(200), nullable=False)
    student_count = Column(Integer, nullable=False, default=150)
    setup_amount_usd = Column(Integer, nullable=False)
    monthly_amount_usd = Column(Integer, nullable=False)
    payment_provider = Column(String(40), nullable=False, default="Paddle")
    payment_status = Column(String(30), nullable=False, default="PENDING")
    subscription_status = Column(String(30), nullable=False, default="INACTIVE")
    uploaded_files = Column(JSON, nullable=False, default=list)
    conversation_summary = Column(Text, nullable=False, default="")
    provisioned = Column(Boolean, nullable=False, default=False)
    provisioned_url = Column(String(300), nullable=True)
    provisioned_credentials = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    product = relationship("Product", back_populates="orders")


class EmailLog(Base):
    __tablename__ = "email_logs"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(
        Integer, ForeignKey("orders.id", ondelete="SET NULL"), nullable=True
    )
    to_email = Column(String(200), nullable=False)
    subject = Column(String(300), nullable=False)
    body_text = Column(Text, nullable=False)
    body_html = Column(Text, nullable=False, default="")
    provider = Column(String(40), nullable=False, default="Sandbox")
    status = Column(String(40), nullable=False, default="SENT")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
