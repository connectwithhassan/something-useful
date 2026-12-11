from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Conversation, EmailLog, Lead, Message, Order, OutboundQueue
from ..schemas import RouterTickRequest
from ..services.timezone_router import evaluate_pkt_routing, run_scheduler_tick

router = APIRouter(prefix="/api", tags=["Dashboard & PKT Router"])


@router.get("/dashboard/overview")
def get_dashboard_overview(
    simulated_pkt_hour: float | None = Query(default=None, ge=0.0, lt=24.0),
    db: Session = Depends(get_db),
):
    routing = evaluate_pkt_routing(simulated_pkt_hour)
    active_campaign = (
        db.query(Campaign).filter(Campaign.is_active == True).first()  # noqa: E712
    )

    total_leads = db.query(Lead).count()
    audited_leads = db.query(Lead).filter(Lead.product_fit.isnot(None)).count()
    queued_pending = (
        db.query(OutboundQueue).filter(OutboundQueue.status == "PENDING").count()
    )
    sent_outreach = (
        db.query(OutboundQueue).filter(OutboundQueue.status == "SENT").count()
    )
    pending_drafts = (
        db.query(Message).filter(Message.approval_status == "DRAFT_PENDING").count()
    )
    paid_orders = db.query(Order).filter(Order.payment_status == "PAID").all()
    total_setup_revenue = sum(o.setup_amount_usd for o in paid_orders)
    total_mrr = sum(o.monthly_amount_usd for o in paid_orders)

    au_leads_count = db.query(Lead).filter(Lead.region_slot == "AUSTRALIA").count()
    au_queued_count = (
        db.query(OutboundQueue)
        .filter(
            OutboundQueue.target_region == "AUSTRALIA",
            OutboundQueue.status == "PENDING",
        )
        .count()
    )
    au_sent_count = (
        db.query(OutboundQueue)
        .filter(
            OutboundQueue.target_region == "AUSTRALIA",
            OutboundQueue.status == "SENT",
        )
        .count()
    )

    queue_by_region = {}
    for region in ("UK", "US_EAST_CENTRAL", "US_WEST", "AUSTRALIA"):
        queue_by_region[region] = {
            "pending": db.query(OutboundQueue)
            .filter(
                OutboundQueue.target_region == region,
                OutboundQueue.status == "PENDING",
            )
            .count(),
            "sent": db.query(OutboundQueue)
            .filter(
                OutboundQueue.target_region == region,
                OutboundQueue.status == "SENT",
            )
            .count(),
        }

    return {
        "routing": routing,
        "active_campaign": {
            "id": active_campaign.id,
            "name": active_campaign.name,
            "reply_mode": active_campaign.reply_mode,
            "working_window": f"{active_campaign.working_window_start} – {active_campaign.working_window_end} PKT",
            "countries": active_campaign.countries,
            "target_audiences": active_campaign.target_audiences,
        }
        if active_campaign
        else None,
        "kpis": {
            "total_leads": total_leads,
            "audited_leads": audited_leads,
            "queued_pending": queued_pending,
            "sent_outreach": sent_outreach,
            "pending_drafts": pending_drafts,
            "open_conversations": db.query(Conversation).count(),
            "paid_orders": len(paid_orders),
            "setup_revenue_usd": total_setup_revenue,
            "mrr_usd": total_mrr,
            "order_emails_sent": db.query(EmailLog).count(),
        },
        "queue_by_region": queue_by_region,
        "australia_overnight_digest": {
            "total_au_leads": au_leads_count,
            "au_queued_for_4am_pkt": au_queued_count,
            "au_dispatched_overnight": au_sent_count,
            "note": "Australia runs in Background Auto-Queue (4:00 AM – 7:00 AM PKT = 9:00 AM – 12:00 PM Sydney/Melbourne); replies surface at 6:00 PM PKT.",
        },
    }


@router.get("/router/status")
def get_router_status(
    simulated_pkt_hour: float | None = Query(default=None, ge=0.0, lt=24.0),
):
    return evaluate_pkt_routing(simulated_pkt_hour)


@router.post("/router/tick")
def trigger_router_tick(
    payload: RouterTickRequest, db: Session = Depends(get_db)
):
    return run_scheduler_tick(db, simulated_pkt_hour=payload.simulated_pkt_hour)
