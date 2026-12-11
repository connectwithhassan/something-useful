from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Conversation, Lead
from ..schemas import LeadOut, ScrapeRequest, ScrapeResponse
from ..services.matcher import audit_and_match_lead
from ..services.scraper import scrape_leads_for_campaign
from ..services.timezone_router import queue_lead_for_pkt_window

router = APIRouter(prefix="/api/leads", tags=["Leads & AI Matcher"])


@router.get("", response_model=list[LeadOut])
def list_leads(
    country: str | None = None,
    product_fit: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(Lead)
    if country:
        q = q.filter(Lead.country == country)
    if product_fit:
        q = q.filter(Lead.product_fit == product_fit)
    if status:
        q = q.filter(Lead.status == status)
    return q.order_by(Lead.id.desc()).all()


@router.get("/{lead_id}", response_model=LeadOut)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.post("/scrape", response_model=ScrapeResponse)
def scrape_leads(payload: ScrapeRequest, db: Session = Depends(get_db)):
    active_campaign = (
        db.query(Campaign).filter(Campaign.is_active == True).first()  # noqa: E712
    )
    added, filtered_gov = scrape_leads_for_campaign(
        db=db,
        campaign_id=active_campaign.id if active_campaign else None,
        countries=payload.countries,
        audiences=payload.audiences,
        limit=payload.limit,
    )
    if payload.auto_audit:
        added = [audit_and_match_lead(db, lead) for lead in added]

    return ScrapeResponse(
        added_count=len(added),
        filtered_government_count=filtered_gov,
        leads=added,
    )


@router.post("/{lead_id}/audit", response_model=LeadOut)
def audit_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return audit_and_match_lead(db, lead)


@router.post("/{lead_id}/queue")
def queue_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.opted_out:
        raise HTTPException(status_code=400, detail="Lead has opted out")
    if not lead.product_fit:
        audit_and_match_lead(db, lead)
    item = queue_lead_for_pkt_window(db, lead)
    return {
        "queued": True,
        "queue_id": item.id,
        "target_region": item.target_region,
        "scheduled_pkt_window": item.scheduled_pkt_window,
    }


@router.post("/queue-all-audited")
def queue_all_audited(db: Session = Depends(get_db)):
    audited = (
        db.query(Lead)
        .filter(Lead.status == "AUDITED", Lead.opted_out == False)  # noqa: E712
        .all()
    )
    count = 0
    for lead in audited:
        queue_lead_for_pkt_window(db, lead)
        count += 1
    return {"queued_count": count}


@router.post("/{lead_id}/start-conversation")
def ensure_conversation(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if not lead.product_fit:
        audit_and_match_lead(db, lead)
    conv = db.query(Conversation).filter(Conversation.lead_id == lead.id).first()
    if not conv:
        conv = Conversation(
            lead_id=lead.id,
            product_code=lead.product_fit or "SMS",
            status="OPEN",
            summary=f"Thread initialized for {lead.institute_name}.",
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)
    return {"conversation_id": conv.id}
