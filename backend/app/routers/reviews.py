"""Review routes: create a review and recompute the reviewee's ratings."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Review, Ride, User
from ..schemas import ReviewCreate, ReviewOut
from ..serializers import recompute_user_rating, serialize_review

router = APIRouter(prefix="/reviews", tags=["reviews"])

ALLOWED_TAGS = {"punctuality", "cleanliness", "communication", "driving"}


@router.post("", response_model=ReviewOut)
def create_review(
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    reviewee = db.get(User, payload.reviewee_id)
    if reviewee is None:
        raise HTTPException(status_code=404, detail="User not found")
    if payload.reviewee_id == user.id:
        raise HTTPException(status_code=409, detail="You cannot review yourself")
    if db.get(Ride, payload.ride_id) is None:
        raise HTTPException(status_code=404, detail="Ride not found")
    bad_tags = set(payload.tags) - ALLOWED_TAGS
    if bad_tags:
        raise HTTPException(status_code=422, detail=f"Invalid tags: {sorted(bad_tags)}")

    review = Review(
        reviewer_id=user.id,
        reviewee_id=payload.reviewee_id,
        ride_id=payload.ride_id,
        rating=payload.rating,
        comment=payload.comment,
        tags=payload.tags,
    )
    db.add(review)
    db.flush()
    recompute_user_rating(db, reviewee)
    db.commit()
    db.refresh(review)
    return serialize_review(review)
