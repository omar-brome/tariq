"""Messaging routes: conversations list, message thread (marks read), send."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Conversation, Message, User
from ..schemas import (
    ConversationOut,
    LastMessage,
    MessageCreate,
    MessageOut,
    RideSummary,
    UserBrief,
)

router = APIRouter(tags=["messages"])


def _get_conversation_for_user(db: Session, conversation_id: int, user: User) -> Conversation:
    convo = db.get(Conversation, conversation_id)
    if convo is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if user.id not in (convo.user_a_id, convo.user_b_id):
        raise HTTPException(status_code=403, detail="Not a participant of this conversation")
    return convo


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    convos = (
        db.query(Conversation)
        .filter(or_(Conversation.user_a_id == user.id, Conversation.user_b_id == user.id))
        .all()
    )
    items: list[tuple[datetime, ConversationOut]] = []
    for convo in convos:
        last = (
            db.query(Message)
            .filter(Message.conversation_id == convo.id)
            .order_by(Message.created_at.desc(), Message.id.desc())
            .first()
        )
        unread = (
            db.query(func.count(Message.id))
            .filter(
                Message.conversation_id == convo.id,
                Message.sender_id != user.id,
                Message.read_at.is_(None),
            )
            .scalar()
            or 0
        )
        other = convo.user_b if convo.user_a_id == user.id else convo.user_a
        ride = convo.ride
        out = ConversationOut(
            id=convo.id,
            ride_id=convo.ride_id,
            ride_summary=RideSummary(
                from_location=ride.from_location,
                to_location=ride.to_location,
                departure_time=ride.departure_time,
            ),
            other_user=UserBrief.model_validate(other),
            last_message=(
                LastMessage(content=last.content, created_at=last.created_at, sender_id=last.sender_id)
                if last
                else None
            ),
            unread_count=unread,
        )
        items.append((last.created_at if last else convo.created_at, out))

    items.sort(key=lambda pair: pair[0], reverse=True)
    return [out for _, out in items]


@router.get("/messages/{conversation_id}", response_model=list[MessageOut])
def get_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    convo = _get_conversation_for_user(db, conversation_id, user)
    messages = (
        db.query(Message)
        .filter(Message.conversation_id == convo.id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )
    # Mark messages addressed to me as read.
    now = datetime.now()
    dirty = False
    for m in messages:
        if m.sender_id != user.id and m.read_at is None:
            m.read_at = now
            dirty = True
    if dirty:
        db.commit()
    return messages


@router.post("/messages", response_model=MessageOut)
def send_message(
    payload: MessageCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    convo = _get_conversation_for_user(db, payload.conversation_id, user)
    if not payload.content.strip():
        raise HTTPException(status_code=422, detail="Message content cannot be empty")
    message = Message(conversation_id=convo.id, sender_id=user.id, content=payload.content)
    db.add(message)
    db.commit()
    db.refresh(message)
    return message
