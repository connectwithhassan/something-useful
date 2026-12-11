"""Module 5: Order-to-Email Dispatcher (Resend + Exact Deal Email Format)."""

from __future__ import annotations

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import EmailLog, Order, Product


def build_order_email_content(order: Order, product: Product) -> tuple[str, str, str]:
    """Generate the exact [NEW ORDER CONFIRMED] Order Deal Email from the spec."""
    location = f"{order.city}, {order.country}".strip(", ") if order.city else order.country
    tier_label = "White-Label Tier" if product.code == "EXAM" else "Turnkey Tier"

    subject = (
        f"[NEW ORDER CONFIRMED] ${order.setup_amount_usd} Setup + "
        f"${order.monthly_amount_usd}/mo — {order.institute_name} ({order.country})"
    )

    if order.uploaded_files:
        files_text = ", ".join(f"[{f['filename']}]" for f in order.uploaded_files)
    else:
        files_text = "[No files attached yet — follow up for logo/CSV]"

    summary = (
        order.conversation_summary.strip()
        or "Direct self-serve onboarding checkout completed via demo/portal link."
    )
    provision_action_url = f"{settings.APP_BASE_URL}/orders?highlight={order.id}"

    body_text = (
        f"Product Ordered: {product.name} ({tier_label})\n"
        f"Client / Institute: {order.institute_name}, {location}\n"
        f"Decision Maker: {order.decision_maker_name} ({order.decision_maker_email})\n"
        f"Payment Status: PAID (${order.setup_amount_usd:.2f} via {order.payment_provider} — Subscription Active)\n"
        f"Onboarding Inputs Collected:\n"
        f"  - Desired Subdomain: {order.desired_subdomain}\n"
        f"  - Student Count: ~{order.student_count} Students\n"
        f"  - Uploaded Files: {files_text}\n"
        f"AI Conversation Summary: {summary}\n"
        f"Action Required: Click [1-Click Provision Workspace] ({provision_action_url}) or deliver credentials within 24 hours.\n"
    )

    body_html = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 640px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #059669; margin-bottom: 12px;">{subject}</h2>
      <ul style="line-height: 1.7; padding-left: 20px;">
        <li><strong>Product Ordered:</strong> {product.name} ({tier_label})</li>
        <li><strong>Client / Institute:</strong> {order.institute_name}, {location}</li>
        <li><strong>Decision Maker:</strong> {order.decision_maker_name} ({order.decision_maker_email})</li>
        <li><strong>Payment Status:</strong> PAID (${order.setup_amount_usd:.2f} via {order.payment_provider} — Subscription Active)</li>
        <li><strong>Onboarding Inputs Collected:</strong>
          <ul>
            <li>Desired Subdomain: <code>{order.desired_subdomain}</code></li>
            <li>Student Count: ~{order.student_count} Students</li>
            <li>Uploaded Files: {files_text}</li>
          </ul>
        </li>
        <li><strong>AI Conversation Summary:</strong> {summary}</li>
        <li><strong>Action Required:</strong> <a href="{provision_action_url}">[1-Click Provision Workspace]</a> (deliver within 24 hours)</li>
      </ul>
    </div>
    """
    return subject, body_text, body_html.strip()


def dispatch_order_confirmation_email(
    db: Session, order: Order, product: Product
) -> EmailLog:
    """Send Order Deal Email via Resend if configured, and always log in EmailLog."""
    subject, body_text, body_html = build_order_email_content(order, product)
    provider = "Sandbox"
    status = "DELIVERED_SANDBOX"

    if settings.RESEND_API_KEY:
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                    json={
                        "from": settings.RESEND_FROM_EMAIL,
                        "to": [settings.ORDER_ALERT_EMAIL],
                        "subject": subject,
                        "html": body_html,
                        "text": body_text,
                    },
                )
                if resp.status_code < 400:
                    provider = "Resend"
                    status = "SENT"
        except Exception:
            pass

    log = EmailLog(
        order_id=order.id,
        to_email=settings.ORDER_ALERT_EMAIL,
        subject=subject,
        body_text=body_text,
        body_html=body_html,
        provider=provider,
        status=status,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
