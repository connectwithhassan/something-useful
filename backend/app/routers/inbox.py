from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Conversation, Message
from ..schemas import (
    ApproveMessageRequest,
    ConversationDetailOut,
    ConversationSummaryOut,
    MessageOut,
    SimulateReplyRequest,
)
from ..services.ai_closer import handle_inbound_reply

router = APIRouter(prefix="/api", tags=["AI Sales Closer Inbox"])


@router.get("/conversations", response_model=list[ConversationSummaryOut])
def list_conversations(db: Session = Depends(get_db)):
    convs = db.query(Conversation).order_by(Conversation.updated_at.desc()).all()
    result: list[ConversationSummaryOut] = []
    for conv in convs:
        latest = conv.messages[-1] if conv.messages else None
        has_pending = any(m.approval_status == "DRAFT_PENDING" for m in conv.messages)
        result.append(
            ConversationSummaryOut(
                id=conv.id,
                lead_id=conv.lead_id,
                product_code=conv.product_code,
                status=conv.status,
                summary=conv.summary,
                updated_at=conv.updated_at,
                lead=conv.lead,
                latest_message=latest,
                has_pending_draft=has_pending,
            )
        )
    return result


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(conversation_id: int, db: Session = Depends(get_db)):
    conv = (
        db.query(Conversation).filter(Conversation.id == conversation_id).first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.post("/conversations/{conversation_id}/simulate-reply")
def simulate_client_reply(
    conversation_id: int,
    payload: SimulateReplyRequest,
    db: Session = Depends(get_db),
):
    conv = (
        db.query(Conversation).filter(Conversation.id == conversation_id).first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    res = handle_inbound_reply(db, conv, payload.reply_text, payload.subject)
    return {
        "mode": res["mode"],
        "inbound_message": MessageOut.model_validate(res["inbound"]),
        "outbound_message": MessageOut.model_validate(res["outbound"]),
        "conversation_status": conv.status,
    }


@router.post("/messages/{message_id}/approve", response_model=MessageOut)
def approve_draft_message(
    message_id: int,
    payload: ApproveMessageRequest,
    db: Session = Depends(get_db),
):
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    if payload.edited_body is not None and payload.edited_body.strip():
        msg.body = payload.edited_body.strip()
    msg.approval_status = "APPROVED_SENT"
    conv = msg.conversation
    if conv.status == "NEEDS_APPROVAL":
        conv.status = "OPEN"
    conv.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(msg)
    return msg


@router.post("/messages/{message_id}/reject", response_model=MessageOut)
def reject_draft_message(message_id: int, db: Session = Depends(get_db)):
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    msg.approval_status = "REJECTED"
    msg.conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(msg)
    return msg
