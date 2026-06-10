"""Auth routes: phone OTP login flow (demo), JWT cookie session."""
import random
import re
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..auth import COOKIE_NAME, TOKEN_TTL_DAYS, create_token, get_current_user
from ..database import get_db
from ..models import User
from ..schemas import RequestOTPIn, UserFull, VerifyOTPIn
from ..serializers import serialize_user_full

router = APIRouter(prefix="/auth", tags=["auth"])

# Lebanese mobile format, e.g. "+961 3 100 100" or "+96170123456"
LEBANESE_PHONE_RE = re.compile(r"^\+961\s?\d{1,2}\s?\d{3}\s?\d{3,4}$")

# In-memory OTP store (demo only): normalized phone -> (code, expires_at)
OTP_STORE: dict[str, tuple[str, datetime]] = {}
OTP_TTL = timedelta(minutes=5)


def _normalize_phone(phone: str) -> str:
    return phone.replace(" ", "")


def _find_user_by_phone(db: Session, phone: str) -> User | None:
    normalized = _normalize_phone(phone)
    return (
        db.query(User)
        .filter(func.replace(User.phone, " ", "") == normalized)
        .first()
    )


@router.post("/request-otp")
def request_otp(payload: RequestOTPIn):
    phone = payload.phone.strip()
    if not LEBANESE_PHONE_RE.match(phone):
        raise HTTPException(
            status_code=422,
            detail="Invalid Lebanese phone number. Expected format: +961 XX XXX XXX (e.g. +961 3 100 100).",
        )
    code = f"{random.randint(0, 999999):06d}"
    OTP_STORE[_normalize_phone(phone)] = (code, datetime.now() + OTP_TTL)
    # NOTE: dev_code is returned in the response because this is a demo app
    # with no SMS gateway. In production the code would be sent via SMS only.
    return {"message": "OTP sent", "dev_code": code}


@router.post("/verify-otp", response_model=UserFull)
def verify_otp(payload: VerifyOTPIn, response: Response, db: Session = Depends(get_db)):
    phone = payload.phone.strip()
    normalized = _normalize_phone(phone)

    entry = OTP_STORE.get(normalized)
    if not entry or entry[0] != payload.code or entry[1] < datetime.now():
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    user = _find_user_by_phone(db, phone)
    if user is None:
        if not payload.name or not payload.name.strip():
            raise HTTPException(status_code=422, detail="name_required")
        avatar_n = (db.query(func.count(User.id)).scalar() or 0) % 70 + 1
        user = User(
            name=payload.name.strip(),
            phone=phone,
            profile_pic=f"https://i.pravatar.cc/150?img={avatar_n}",
            verified_phone=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    OTP_STORE.pop(normalized, None)

    token = create_token(user.id)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=TOKEN_TTL_DAYS * 24 * 3600,
    )
    return serialize_user_full(db, user)


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME, path="/")
    return {"message": "Logged out"}


@router.get("/me", response_model=UserFull)
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user_full(db, user)
