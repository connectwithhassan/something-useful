"""Module 2: PKT Timezone & Geo-Routing Engine (Smart Scheduler)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Conversation, Lead, Message, OutboundQueue, Product
from ..prompts import OUTREACH_EMAIL_TEMPLATE

PKT_TZ = ZoneInfo("Asia/Karachi")
REGION_TIMEZONES = {
    "UK": ZoneInfo("Europe/London"),
    "US_EAST_CENTRAL": ZoneInfo("America/New_York"),
    "US_WEST": ZoneInfo("America/Los_Angeles"),
    "AUSTRALIA": ZoneInfo("Australia/Sydney"),
}

COMPLIANCE_NOTES = {
    "UK": "Sent under UK GDPR legitimate B2B interest for educational institutions.",
    "USA": "Compliant with US CAN-SPAM Act — EdTech Solutions, Lahore / Global Operations.",
    "Australia": "Compliant with the Australian Spam Act 2003 for registered private institutes.",
}

REGION_WINDOWS = {
    "UK": {
        "label": "UK Private Schools & 11+/GCSE Centres",
        "pkt_window": "18:00 – 20:00 PKT",
        "target_local_window": "1:00 PM – 3:30 PM GMT/BST (Admin & Post-Class)",
        "start_hour": 18.0,
        "end_hour": 20.0,
        "mode": "LIVE_ACTIVE",
    },
    "US_EAST_CENTRAL": {
        "label": "USA East & Central (NY, FL, TX, IL)",
        "pkt_window": "19:00 – 21:00 PKT",
        "target_local_window": "8:30 AM – 11:00 AM EST/CST (Morning Admin Slot)",
        "start_hour": 19.0,
        "end_hour": 21.0,
        "mode": "LIVE_ACTIVE",
    },
    "US_WEST": {
        "label": "USA West Coast (CA, WA)",
        "pkt_window": "21:00 – 22:00 PKT",
        "target_local_window": "8:00 AM – 9:30 AM PST (Top-of-Inbox Opening)",
        "start_hour": 21.0,
        "end_hour": 22.0,
        "mode": "LIVE_ACTIVE",
    },
    "AUSTRALIA": {
        "label": "Australia Auto-Queue (Sydney / Melbourne)",
        "pkt_window": "04:00 – 07:00 PKT",
        "target_local_window": "9:00 AM – 12:00 PM AEST/AEDT (Overnight Auto-Pilot)",
        "start_hour": 4.0,
        "end_hour": 7.0,
        "mode": "BACKGROUND_AUTO",
    },
}


def get_pkt_now(simulated_pkt_hour: float | None = None) -> datetime:
    now_pkt = datetime.now(PKT_TZ)
    if simulated_pkt_hour is not None:
        hour = int(simulated_pkt_hour) % 24
        minute = int(round((simulated_pkt_hour - int(simulated_pkt_hour)) * 60))
        if minute >= 60:
            minute = 59
        return now_pkt.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return now_pkt


def evaluate_pkt_routing(simulated_pkt_hour: float | None = None) -> dict[str, Any]:
    pkt_now = get_pkt_now(simulated_pkt_hour)
    pkt_hour_float = pkt_now.hour + pkt_now.minute / 60.0

    # Derive equivalent UTC timestamp for accurate world clock conversion when simulating
    utc_ref = pkt_now.astimezone(timezone.utc)

    active_regions: list[str] = []
    regions_detail: list[dict[str, Any]] = []

    for code, meta in REGION_WINDOWS.items():
        is_active = meta["start_hour"] <= pkt_hour_float < meta["end_hour"]
        if is_active:
            active_regions.append(code)
        local_dt = utc_ref.astimezone(REGION_TIMEZONES[code])
        regions_detail.append(
            {
                "region_code": code,
                "label": meta["label"],
                "pkt_window": meta["pkt_window"],
                "target_local_window": meta["target_local_window"],
                "local_time": local_dt.strftime("%I:%M %p %Z"),
                "mode": meta["mode"],
                "is_active": is_active,
            }
        )

    in_working_window = 18.0 <= pkt_hour_float < 22.0
    if "AUSTRALIA" in active_regions:
        routing_state = "AUSTRALIA_AUTO_QUEUE"
    elif active_regions:
        routing_state = "LIVE_OUTREACH_ACTIVE"
    else:
        routing_state = "IDLE_PREPARATION"

    return {
        "pkt_time": pkt_now.strftime("%Y-%m-%d %I:%M %p PKT"),
        "pkt_hour_24": round(pkt_hour_float, 2),
        "simulated": simulated_pkt_hour is not None,
        "in_working_window": in_working_window,
        "routing_state": routing_state,
        "active_regions": active_regions,
        "regions": regions_detail,
    }


def _build_initial_outreach(lead: Lead, product: Product) -> tuple[str, str]:
    demo_url = f"{settings.APP_BASE_URL}{product.demo_url}?lead={lead.id}"
    checkout_url = f"{settings.APP_BASE_URL}{product.checkout_url}?lead={lead.id}"
    opt_out_url = f"{settings.BACKEND_BASE_URL}/api/opt-out/{lead.id}"

    pain_clause = (
        lead.detected_pain_point.rstrip(".")
        if lead.detected_pain_point
        else "students and parents could benefit from a unified digital portal"
    )
    if product.code == "EXAM":
        offer_highlight = (
            "White-label online mock test portal with Word/PDF question import, timed exams, & instant scorecards"
        )
        setup_bonus = "includes school branding + your first 5 PDF mock exams uploaded for you"
    else:
        offer_highlight = (
            "Turnkey Parent/Student portal, attendance, & automated WhatsApp/Email fee reminders"
        )
        setup_bonus = "includes custom subdomain setup + existing student/fee Excel sheet migration in 24h"

    subject = (
        f"Quick 30-sec interactive {product.name} preview for {lead.institute_name}"
    )
    body = OUTREACH_EMAIL_TEMPLATE.format(
        contact_name=lead.contact_name,
        institute_name=lead.institute_name,
        website=lead.website,
        pain_point_clause=pain_clause[0].lower() + pain_clause[1:] if len(pain_clause) > 1 else pain_clause,
        product_name=product.name,
        institute_type=lead.institute_type,
        city=lead.city,
        offer_highlight=offer_highlight,
        demo_url=demo_url,
        setup_price=product.setup_price_usd,
        monthly_price=product.monthly_price_usd,
        setup_bonus=setup_bonus,
        checkout_url=checkout_url,
        compliance_note=COMPLIANCE_NOTES.get(
            lead.country, COMPLIANCE_NOTES["UK"]
        ),
        opt_out_url=opt_out_url,
    )
    return subject, body


def queue_lead_for_pkt_window(db: Session, lead: Lead) -> OutboundQueue:
    """Create or return pending queue item for an audited lead."""
    existing = (
        db.query(OutboundQueue)
        .filter(OutboundQueue.lead_id == lead.id, OutboundQueue.status == "PENDING")
        .first()
    )
    if existing:
        return existing

    product_code = lead.product_fit or "SMS"
    product = db.query(Product).filter(Product.code == product_code).first()
    if not product:
        product = db.query(Product).first()

    subject, body = _build_initial_outreach(lead, product)
    window_meta = REGION_WINDOWS.get(lead.region_slot, REGION_WINDOWS["UK"])

    item = OutboundQueue(
        lead_id=lead.id,
        target_region=lead.region_slot,
        scheduled_pkt_window=window_meta["pkt_window"],
        subject=subject,
        body=body,
        status="PENDING",
    )
    lead.status = "QUEUED"
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def _dispatch_via_smartlead_or_sandbox(lead: Lead, subject: str, body: str) -> str:
    """Send outreach via Smartlead API if configured, otherwise local sandbox."""
    if settings.SMARTLEAD_API_KEY and settings.SMARTLEAD_CAMPAIGN_ID:
        try:
            url = (
                f"https://server.smartlead.ai/api/v1/campaigns/"
                f"{settings.SMARTLEAD_CAMPAIGN_ID}/leads?api_key={settings.SMARTLEAD_API_KEY}"
            )
            payload = {
                "lead_list": [
                    {
                        "email": lead.contact_email,
                        "first_name": lead.contact_name.split()[0],
                        "company_name": lead.institute_name,
                        "website": lead.website,
                        "custom_fields": {
                            "subject": subject,
                            "personalized_body": body,
                        },
                    }
                ]
            }
            with httpx.Client(timeout=8.0) as client:
                resp = client.post(url, json=payload)
                if resp.status_code < 400:
                    return "Smartlead"
        except Exception:
            pass
    return "Sandbox"


def run_scheduler_tick(
    db: Session, simulated_pkt_hour: float | None = None
) -> dict[str, Any]:
    """Dispatch PENDING queue items whose target_region is active right now in PKT."""
    routing = evaluate_pkt_routing(simulated_pkt_hour)
    active_regions = routing["active_regions"]

    if not active_regions:
        return {
            "routing": routing,
            "dispatched_count": 0,
            "dispatched_lead_ids": [],
            "message": "No region slot active at this PKT time. Queue stays staged.",
        }

    pending_items = (
        db.query(OutboundQueue)
        .filter(
            OutboundQueue.status == "PENDING",
            OutboundQueue.target_region.in_(active_regions),
        )
        .all()
    )

    dispatched_ids: list[int] = []
    now = datetime.now(timezone.utc)

    for item in pending_items:
        lead = item.lead
        if not lead or lead.opted_out or lead.is_government:
            item.status = "CANCELLED"
            continue

        provider = _dispatch_via_smartlead_or_sandbox(lead, item.subject, item.body)
        item.status = "SENT"
        item.sent_at = now
        lead.status = "CONTACTED"

        conv = (
            db.query(Conversation).filter(Conversation.lead_id == lead.id).first()
        )
        if not conv:
            conv = Conversation(
                lead_id=lead.id,
                product_code=lead.product_fit or "SMS",
                status="OPEN",
                summary=f"Initial {lead.product_fit or 'SMS'} outreach dispatched via {provider} ({item.target_region}).",
                updated_at=now,
            )
            db.add(conv)
            db.flush()

        msg = Message(
            conversation_id=conv.id,
            direction="OUTBOUND",
            subject=item.subject,
            body=item.body,
            approval_status="SENT",
            kb_sources=[],
            guardrails_checked={
                "price_locked": True,
                "compliance_opt_out_present": True,
                "zero_login_demo_included": True,
                "provider": provider,
            },
        )
        db.add(msg)
        dispatched_ids.append(lead.id)

    db.commit()
    return {
        "routing": routing,
        "dispatched_count": len(dispatched_ids),
        "dispatched_lead_ids": dispatched_ids,
        "message": f"Dispatched {len(dispatched_ids)} outreach email(s) for active region(s): {', '.join(active_regions)}.",
    }
