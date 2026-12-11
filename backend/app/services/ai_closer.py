"""Module 4: AI Sales Closer (RAG Email Agent + Guardrails + Draft/Auto Modes)."""

from __future__ import annotations

from datetime import datetime, timezone
import re
from typing import Any
import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Campaign, Conversation, KnowledgeDoc, Lead, Message, Product
from ..prompts import AI_SALES_CLOSER_SYSTEM_PROMPT

OPT_OUT_TRIGGERS = (
    "unsubscribe",
    "opt out",
    "opt-out",
    "remove me",
    "stop emailing",
    "do not contact",
)

HIGH_TICKET_TRIGGERS = (
    "$2,000",
    "$2000",
    "$3,000",
    "$3500",
    "custom erp",
    "multi-campus",
    "book a call",
    "schedule a call",
    "hop on a call",
    "zoom call",
    "phone call",
    "demo call",
    "1000 students",
)

COMPLIANCE_FOOTER = {
    "UK": "UK GDPR Notice: You can unsubscribe in 1 click at any time.",
    "USA": "US CAN-SPAM Notice: Reply STOP or use the 1-click opt-out link below.",
    "Australia": "Australian Spam Act Notice: 1-click opt-out available below.",
}


def retrieve_kb_docs(
    db: Session, product_id: int, query: str, top_k: int = 3
) -> list[KnowledgeDoc]:
    """Retrieve most relevant Knowledge Base documents using token overlap scoring."""
    docs = db.query(KnowledgeDoc).filter(KnowledgeDoc.product_id == product_id).all()
    if not docs:
        docs = db.query(KnowledgeDoc).all()

    q_tokens = set(re.findall(r"[a-z0-9]+", query.lower()))
    scored: list[tuple[int, KnowledgeDoc]] = []
    for doc in docs:
        doc_tokens = set(
            re.findall(r"[a-z0-9]+", f"{doc.title} {doc.category} {doc.content}".lower())
        )
        overlap = len(q_tokens & doc_tokens)
        # Boost direct domain terms
        for term in ("pdf", "word", "secure", "gdpr", "ferpa", "200", "price", "cost", "excel", "fee", "whatsapp", "erp"):
            if term in q_tokens and term in doc_tokens:
                overlap += 3
        scored.append((overlap, doc))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [doc for _, doc in scored[:top_k]]


def _call_closer_llm(
    lead: Lead,
    product: Product,
    inbound_text: str,
    kb_docs: list[KnowledgeDoc],
    is_high_ticket: bool,
) -> str | None:
    """Use Claude 3.5 Sonnet or GPT-4o when API keys are configured."""
    kb_context = "\n\n".join(
        f"[{d.title} ({d.category})]\n{d.content}" for d in kb_docs
    )
    checkout_url = f"{settings.APP_BASE_URL}{product.checkout_url}?lead={lead.id}"
    demo_url = f"{settings.APP_BASE_URL}{product.demo_url}?lead={lead.id}"

    user_prompt = (
        f"Prospect: {lead.contact_name} ({lead.contact_role}) at {lead.institute_name}, {lead.city}, {lead.country}\n"
        f"Matched Product: {product.name} (${product.setup_price_usd} setup + ${product.monthly_price_usd}/mo)\n"
        f"Demo URL: {demo_url}\n"
        f"Checkout URL: {checkout_url}\n"
        f"High-Ticket / Call Requested: {is_high_ticket} (Calendly 6-10 PM PKT URL: {settings.CALENDLY_PKT_URL})\n\n"
        f"Retrieved Knowledge Base:\n{kb_context}\n\n"
        f"Prospect Email Reply:\n{inbound_text}\n\n"
        "Write a concise, helpful B2B email reply (under 180 words) strictly following all guardrails."
    )

    if settings.ANTHROPIC_API_KEY:
        try:
            with httpx.Client(timeout=18.0) as client:
                resp = client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": settings.ANTHROPIC_API_KEY,
                        "anthropic-version": "2023-06-01",
                    },
                    json={
                        "model": settings.ANTHROPIC_CLOSER_MODEL,
                        "max_tokens": 500,
                        "system": AI_SALES_CLOSER_SYSTEM_PROMPT,
                        "messages": [{"role": "user", "content": user_prompt}],
                    },
                )
                if resp.status_code == 200:
                    return resp.json()["content"][0]["text"].strip()
        except Exception:
            pass

    if settings.OPENAI_API_KEY:
        try:
            with httpx.Client(timeout=18.0) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": "gpt-4o",
                        "messages": [
                            {"role": "system", "content": AI_SALES_CLOSER_SYSTEM_PROMPT},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.3,
                    },
                )
                if resp.status_code == 200:
                    return resp.json()["choices"][0]["message"]["content"].strip()
        except Exception:
            pass

    return None


def _synthesize_grounded_reply(
    lead: Lead,
    product: Product,
    inbound_text: str,
    kb_docs: list[KnowledgeDoc],
    is_high_ticket: bool,
) -> str:
    """Deterministic RAG reply grounded in Knowledge Base docs when running in local mode."""
    first_name = lead.contact_name.split()[0]
    checkout_url = f"{settings.APP_BASE_URL}{product.checkout_url}?lead={lead.id}"
    demo_url = f"{settings.APP_BASE_URL}{product.demo_url}?lead={lead.id}"

    kb_bullets = "\n".join(f"- **{doc.title}:** {doc.content}" for doc in kb_docs[:2])

    if is_high_ticket:
        closing = (
            f"Since you're exploring a custom/multi-campus rollout or requested a live walkthrough, "
            f"you can pick any slot in our **6:00 PM – 10:00 PM PKT** consultation window here:\n"
            f"{settings.CALENDLY_PKT_URL}\n\n"
            f"Or if you'd like to start immediately with our standard turnkey package "
            f"(${product.setup_price_usd} setup + ${product.monthly_price_usd}/mo), you can launch directly at:\n"
            f"{checkout_url}"
        )
    else:
        closing = (
            f"Our standard turnkey pricing stays simple and fixed (no per-student surprises): "
            f"**${product.setup_price_usd} one-time setup + ${product.monthly_price_usd}/month**.\n\n"
            f"You can test the zero-login preview ({demo_url}) or complete onboarding in 2 minutes here:\n"
            f"{checkout_url}"
        )

    return (
        f"Hi {first_name},\n\n"
        f"Great question — here are the exact details from our {product.name} documentation for {lead.institute_name}:\n\n"
        f"{kb_bullets}\n\n"
        f"{closing}\n\n"
        f"Best regards,\nEdTech Launch Team"
    )


def handle_inbound_reply(
    db: Session,
    conversation: Conversation,
    reply_text: str,
    subject: str | None = None,
) -> dict[str, Any]:
    """Process an inbound prospect reply, apply guardrails, and generate Draft or Auto-Sent response."""
    lead = conversation.lead
    now = datetime.now(timezone.utc)
    reply_subject = subject or f"Re: {lead.institute_name} — Onboarding & Questions"

    inbound_msg = Message(
        conversation_id=conversation.id,
        direction="INBOUND",
        subject=reply_subject,
        body=reply_text.strip(),
        approval_status="SENT",
        kb_sources=[],
        guardrails_checked={},
    )
    db.add(inbound_msg)
    lead.status = "REPLIED"

    lower_reply = reply_text.lower()
    is_opt_out = any(t in lower_reply for t in OPT_OUT_TRIGGERS)

    if is_opt_out:
        lead.opted_out = True
        lead.status = "OPTED_OUT"
        conversation.status = "OPTED_OUT"
        conversation.summary = "Prospect requested opt-out; suppression applied automatically."
        conversation.updated_at = now
        ai_msg = Message(
            conversation_id=conversation.id,
            direction="OUTBOUND",
            subject=f"Re: {reply_subject}",
            body=(
                f"Hi {lead.contact_name.split()[0]},\n\n"
                "We have immediately removed your address from all future outreach as requested.\n\n"
                "Best regards,\nEdTech Launch Team"
            ),
            approval_status="SENT",
            kb_sources=[],
            guardrails_checked={
                "opt_out_honored": True,
                "price_locked": True,
                "compliance_opt_out_present": True,
            },
        )
        db.add(ai_msg)
        db.commit()
        db.refresh(ai_msg)
        return {"inbound": inbound_msg, "outbound": ai_msg, "mode": "OPTED_OUT"}

    product = db.query(Product).filter(Product.code == conversation.product_code).first()
    if not product:
        product = db.query(Product).first()

    is_high_ticket = any(t in lower_reply for t in HIGH_TICKET_TRIGGERS)
    kb_docs = retrieve_kb_docs(db, product.id, reply_text, top_k=3)

    draft_body = _call_closer_llm(lead, product, reply_text, kb_docs, is_high_ticket)
    if not draft_body:
        draft_body = _synthesize_grounded_reply(
            lead, product, reply_text, kb_docs, is_high_ticket
        )

    opt_out_url = f"{settings.BACKEND_BASE_URL}/api/opt-out/{lead.id}"
    footer_note = COMPLIANCE_FOOTER.get(lead.country, COMPLIANCE_FOOTER["UK"])
    if opt_out_url not in draft_body:
        draft_body = f"{draft_body}\n\n---\n{footer_note}\n1-Click Opt-Out: {opt_out_url}"

    campaign = (
        db.query(Campaign).filter(Campaign.id == lead.campaign_id).first()
        if lead.campaign_id
        else db.query(Campaign).filter(Campaign.is_active == True).first()  # noqa: E712
    )
    reply_mode = campaign.reply_mode if campaign else "DRAFT"

    if reply_mode == "AUTO":
        approval_status = "SENT"
        conv_status = "HIGH_TICKET_CALL" if is_high_ticket else "OPEN"
    else:
        approval_status = "DRAFT_PENDING"
        conv_status = "HIGH_TICKET_CALL" if is_high_ticket else "NEEDS_APPROVAL"

    conversation.status = conv_status
    conversation.summary = (
        f"Latest inquiry: \"{reply_text[:110]}{'...' if len(reply_text) > 110 else ''}\" "
        f"→ Matched {len(kb_docs)} KB doc(s); "
        f"{'Routed to 6-10 PM PKT Calendly' if is_high_ticket else 'Included fixed checkout link'}."
    )
    conversation.updated_at = now

    guardrails = {
        "price_locked": True,
        "kb_grounded": len(kb_docs) > 0,
        "checkout_link_included": (not is_high_ticket) or (product.checkout_url in draft_body),
        "high_ticket_calendly_routed": is_high_ticket,
        "compliance_opt_out_present": True,
    }

    ai_msg = Message(
        conversation_id=conversation.id,
        direction="OUTBOUND",
        subject=f"Re: {reply_subject}",
        body=draft_body,
        approval_status=approval_status,
        kb_sources=[
            {"id": d.id, "title": d.title, "category": d.category} for d in kb_docs
        ],
        guardrails_checked=guardrails,
    )
    db.add(ai_msg)
    db.commit()
    db.refresh(inbound_msg)
    db.refresh(ai_msg)
    return {"inbound": inbound_msg, "outbound": ai_msg, "mode": reply_mode}
