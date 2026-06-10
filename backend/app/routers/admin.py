"""Admin routes (require is_admin)."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..auth import get_admin_user
from ..database import get_db
from ..models import Booking, Ride, User
from ..schemas import AdminOverview, RideOut, StatusUpdateIn, UserBrief
from ..serializers import serialize_ride

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_admin_user)])

RIDE_STATUSES = {"active", "full", "cancelled", "completed"}


@router.get("/overview", response_model=AdminOverview)
def overview(db: Session = Depends(get_db)):
    heatmap_rows = (
        db.query(
            Ride.from_location,
            Ride.to_location,
            func.count(Ride.id).label("count"),
        )
        .group_by(Ride.from_location, Ride.to_location)
        .order_by(func.count(Ride.id).desc())
        .all()
    )
    recent = db.query(User).order_by(User.created_at.desc(), User.id.desc()).limit(5).all()
    return AdminOverview(
        total_rides=db.query(func.count(Ride.id)).scalar() or 0,
        total_users=db.query(func.count(User.id)).scalar() or 0,
        total_bookings=db.query(func.count(Booking.id)).scalar() or 0,
        active_rides=db.query(func.count(Ride.id)).filter(Ride.status == "active").scalar() or 0,
        route_heatmap=[
            {"from_location": r.from_location, "to_location": r.to_location, "count": r.count}
            for r in heatmap_rows
        ],
        recent_users=[UserBrief.model_validate(u) for u in recent],
    )


@router.get("/rides", response_model=list[RideOut])
def admin_rides(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Ride)
    if status:
        q = q.filter(Ride.status == status)
    rides = q.order_by(Ride.departure_time.desc()).all()
    return [serialize_ride(db, r) for r in rides]


@router.put("/rides/{ride_id}", response_model=RideOut)
def admin_update_ride(ride_id: int, payload: StatusUpdateIn, db: Session = Depends(get_db)):
    ride = db.get(Ride, ride_id)
    if ride is None:
        raise HTTPException(status_code=404, detail="Ride not found")
    if payload.status not in RIDE_STATUSES:
        raise HTTPException(status_code=422, detail=f"Invalid status. Allowed: {sorted(RIDE_STATUSES)}")
    ride.status = payload.status
    db.commit()
    db.refresh(ride)
    return serialize_ride(db, ride)
