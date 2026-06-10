"""User routes: public profile + reviews received / given."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Review, User
from ..schemas import ReviewOut, UserFull
from ..serializers import serialize_review, serialize_user_full

router = APIRouter(prefix="/users", tags=["users"])


def _get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/{user_id}/profile", response_model=UserFull)
def user_profile(user_id: int, db: Session = Depends(get_db)):
    return serialize_user_full(db, _get_user_or_404(db, user_id))


@router.get("/{user_id}/reviews", response_model=list[ReviewOut])
def user_reviews(user_id: int, db: Session = Depends(get_db)):
    _get_user_or_404(db, user_id)
    reviews = (
        db.query(Review)
        .filter(Review.reviewee_id == user_id)
        .order_by(Review.created_at.desc(), Review.id.desc())
        .all()
    )
    return [serialize_review(r) for r in reviews]


@router.get("/{user_id}/reviews/given", response_model=list[ReviewOut])
def user_reviews_given(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    _get_user_or_404(db, user_id)
    reviews = (
        db.query(Review)
        .filter(Review.reviewer_id == user_id)
        .order_by(Review.created_at.desc(), Review.id.desc())
        .all()
    )
    return [serialize_review(r) for r in reviews]
