import secrets
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Conversation, EmailLog, Lead, Order, Product
from ..schemas import EmailLogOut, OrderOut
from ..services.order_mailer import dispatch_order_confirmation_email

router = APIRouter(prefix="/api", tags=["Checkout, Orders & Provisioning"])


def _serialize_order(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        order_code=order.order_code,
        lead_id=order.lead_id,
        product_id=order.product_id,
        product_name=order.product.name if order.product else "",
        product_code=order.product.code if order.product else "",
        institute_name=order.institute_name,
        city=order.city,
        country=order.country,
        decision_maker_name=order.decision_maker_name,
        decision_maker_email=order.decision_maker_email,
        desired_subdomain=order.desired_subdomain,
        student_count=order.student_count,
        setup_amount_usd=order.setup_amount_usd,
        monthly_amount_usd=order.monthly_amount_usd,
        payment_provider=order.payment_provider,
        payment_status=order.payment_status,
        subscription_status=order.subscription_status,
        uploaded_files=order.uploaded_files or [],
        conversation_summary=order.conversation_summary,
        provisioned=order.provisioned,
        provisioned_url=order.provisioned_url,
        provisioned_credentials=order.provisioned_credentials,
        created_at=order.created_at,
    )


@router.post("/checkout/submit", response_model=OrderOut)
async def submit_checkout_order(
    product_slug: str = Form(...),
    institute_name: str = Form(...),
    city: str = Form(""),
    country: str = Form("UK"),
    decision_maker_name: str = Form(...),
    decision_maker_email: str = Form(...),
    desired_subdomain: str = Form(...),
    student_count: int = Form(180),
    payment_provider: str = Form("Paddle"),
    lead_id: int | None = Form(None),
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.slug == product_slug).first()
    if not product:
        raise HTTPException(status_code=404, detail="Selected product not found")

    saved_files: list[dict] = []
    for upload in files:
        if not upload.filename:
            continue
        safe_name = Path(upload.filename).name
        stored_name = f"{uuid4().hex[:8]}_{safe_name}"
        dest = settings.UPLOAD_DIR / stored_name
        content = await upload.read()
        dest.write_bytes(content)
        saved_files.append(
            {
                "filename": safe_name,
                "stored_name": stored_name,
                "url": f"/api/uploads/{stored_name}",
            }
        )

    conv_summary = ""
    if lead_id:
        lead = db.query(Lead).filter(Lead.id == lead_id).first()
        if lead:
            lead.status = "WON"
            conv = (
                db.query(Conversation).filter(Conversation.lead_id == lead.id).first()
            )
            if conv:
                conv.status = "CLOSED_WON"
                conv_summary = conv.summary

    order_code = f"ORD-{product.code}-{uuid4().hex[:6].upper()}"
    order = Order(
        order_code=order_code,
        lead_id=lead_id,
        product_id=product.id,
        institute_name=institute_name.strip(),
        city=city.strip(),
        country=country.strip(),
        decision_maker_name=decision_maker_name.strip(),
        decision_maker_email=decision_maker_email.strip(),
        desired_subdomain=desired_subdomain.strip(),
        student_count=student_count,
        setup_amount_usd=product.setup_price_usd,
        monthly_amount_usd=product.monthly_price_usd,
        payment_provider=payment_provider,
        payment_status="PAID",
        subscription_status="ACTIVE",
        uploaded_files=saved_files,
        conversation_summary=conv_summary
        or f"Self-serve {payment_provider} checkout completed for {student_count} students.",
        provisioned=False,
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    dispatch_order_confirmation_email(db, order, product)
    return _serialize_order(order)


@router.get("/orders", response_model=list[OrderOut])
def list_orders(db: Session = Depends(get_db)):
    orders = db.query(Order).order_by(Order.id.desc()).all()
    return [_serialize_order(o) for o in orders]


@router.post("/orders/{order_id}/provision", response_model=OrderOut)
def provision_workspace(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if not order.provisioned:
        temp_password = f"EdTech-{secrets.token_hex(4)}"
        subdomain = order.desired_subdomain.strip() or f"{order.order_code.lower()}.edtechportal.app"
        live_url = subdomain if subdomain.startswith("http") else f"https://{subdomain}"
        order.provisioned = True
        order.provisioned_url = live_url
        order.provisioned_credentials = {
            "admin_email": order.decision_maker_email,
            "temporary_password": temp_password,
            "tenant_id": f"tenant_{order.order_code.lower()}",
            "migrated_files": [f["filename"] for f in (order.uploaded_files or [])],
        }
        db.commit()
        db.refresh(order)

    return _serialize_order(order)


@router.get("/emails", response_model=list[EmailLogOut])
def list_email_logs(order_id: int | None = None, db: Session = Depends(get_db)):
    q = db.query(EmailLog)
    if order_id is not None:
        q = q.filter(EmailLog.order_id == order_id)
    return q.order_by(EmailLog.id.desc()).all()


@router.get("/uploads/{stored_name}")
def download_uploaded_file(stored_name: str):
    safe_name = Path(stored_name).name
    target = settings.UPLOAD_DIR / safe_name
    if not target.exists():
        raise HTTPException(status_code=404, detail="Uploaded file not found")
    return FileResponse(path=str(target), filename=safe_name)
