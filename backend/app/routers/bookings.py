"""Booking routes: driver confirm/cancel requests, my bookings as passenger."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Booking, User
from ..schemas import BookingOut, StatusUpdateIn
from ..serializers import seats_taken_for, serialize_booking

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.get("/mine", response_model=list[BookingOut])
def my_bookings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bookings = (
        db.query(Booking)
        .filter(Booking.passenger_id == user.id)
        .order_by(Booking.created_at.desc(), Booking.id.desc())
        .all()
    )
    return [serialize_booking(db, b) for b in bookings]


@router.put("/{booking_id}/status", response_model=BookingOut)
def update_booking_status(
    booking_id: int,
    payload: StatusUpdateIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.ride.driver_id != user.id:
        raise HTTPException(status_code=403, detail="Only the ride's driver can update this booking")
    if payload.status not in {"confirmed", "cancelled"}:
        raise HTTPException(status_code=422, detail="Status must be 'confirmed' or 'cancelled'")

    booking.status = payload.status

    # Keep ride fullness in sync with occupied seats.
    ride = booking.ride
    db.flush()
    taken = seats_taken_for(db, ride)
    if len(taken) >= ride.total_seats and ride.status == "active":
        ride.status = "full"
    elif len(taken) < ride.total_seats and ride.status == "full":
        ride.status = "active"

    db.commit()
    db.refresh(booking)
    return serialize_booking(db, booking)
