from uuid import uuid4
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Conversation, Lead, Order, OutboundQueue, Product
from ..schemas import InboundEmailWebhookPayload, PaddleWebhookPayload
from ..services.ai_closer import handle_inbound_reply
from ..services.order_mailer import dispatch_order_confirmation_email
from ..services.paddle import verify_paddle_signature

router = APIRouter(prefix="/api", tags=["Webhooks & Opt-Out"])


@router.post("/webhooks/paddle")
async def paddle_payment_webhook(
    request: Request,
    paddle_signature: str | None = Header(default=None, alias="Paddle-Signature"),
    db: Session = Depends(get_db),
):
    raw_body = await request.body()
    if not verify_paddle_signature(raw_body, paddle_signature):
        raise HTTPException(status_code=401, detail="Invalid Paddle signature")

    payload = PaddleWebhookPayload.model_validate_json(raw_body)
    product = db.query(Product).filter(Product.slug == payload.product_slug).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if payload.lead_id:
        lead = db.query(Lead).filter(Lead.id == payload.lead_id).first()
        if lead:
            lead.status = "WON"

    order = Order(
        order_code=payload.order_code or f"ORD-{product.code}-{uuid4().hex[:6].upper()}",
        lead_id=payload.lead_id,
        product_id=product.id,
        institute_name=payload.institute_name,
        city=payload.city,
        country=payload.country,
        decision_maker_name=payload.decision_maker_name,
        decision_maker_email=payload.decision_maker_email,
        desired_subdomain=payload.desired_subdomain,
        student_count=payload.student_count,
        setup_amount_usd=product.setup_price_usd,
        monthly_amount_usd=product.monthly_price_usd,
        payment_provider=payload.payment_provider,
        payment_status="PAID",
        subscription_status="ACTIVE",
        uploaded_files=[],
        conversation_summary=payload.conversation_summary
        or "Confirmed via Paddle webhook.",
        provisioned=False,
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    email_log = dispatch_order_confirmation_email(db, order, product)
    return {
        "received": True,
        "order_id": order.id,
        "order_code": order.order_code,
        "email_subject": email_log.subject,
    }


@router.post("/webhooks/email-reply")
def inbound_email_webhook(
    payload: InboundEmailWebhookPayload, db: Session = Depends(get_db)
):
    lead = (
        db.query(Lead)
        .filter(Lead.contact_email == payload.from_email.strip().lower())
        .first()
    )
    if not lead:
        lead = (
            db.query(Lead)
            .filter(Lead.contact_email.ilike(payload.from_email.strip()))
            .first()
        )
    if not lead:
        raise HTTPException(status_code=404, detail="No matching lead for sender email")

    conv = db.query(Conversation).filter(Conversation.lead_id == lead.id).first()
    if not conv:
        conv = Conversation(
            lead_id=lead.id,
            product_code=lead.product_fit or "SMS",
            status="OPEN",
            summary="Inbound reply thread opened.",
        )
        db.add(conv)
        db.flush()

    res = handle_inbound_reply(db, conv, payload.body, payload.subject)
    return {
        "processed": True,
        "conversation_id": conv.id,
        "mode": res["mode"],
        "approval_status": res["outbound"].approval_status,
    }


@router.get("/opt-out/{lead_id}", response_class=HTMLResponse)
def one_click_opt_out(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        return HTMLResponse(
            "<h2>Opt-Out Confirmed</h2><p>Your address is not in our active queue.</p>",
            status_code=200,
        )

    lead.opted_out = True
    lead.status = "OPTED_OUT"
    pending_items = (
        db.query(OutboundQueue)
        .filter(OutboundQueue.lead_id == lead.id, OutboundQueue.status == "PENDING")
        .all()
    )
    for item in pending_items:
        item.status = "CANCELLED"
    db.commit()

    return HTMLResponse(
        f"""
        <html>
          <body style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 60px auto; color: #0f172a;">
            <h2>1-Click Opt-Out Confirmed</h2>
            <p><strong>{lead.contact_email}</strong> ({lead.institute_name}) has been permanently removed from all outreach sequences.</p>
          </body>
        </html>
        """,
        status_code=200,
    )
