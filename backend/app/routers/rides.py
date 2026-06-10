"""Ride routes: search, detail, similar, create, book, status, my posts."""
from datetime import date, datetime, time, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Booking, Conversation, Message, Ride, User
from ..schemas import BookingOut, BookRideIn, MyPostOut, RideCreate, RideOut, StatusUpdateIn
from ..serializers import (
    get_exchange_rate,
    seats_taken_for,
    serialize_booking,
    serialize_ride,
)

router = APIRouter(prefix="/rides", tags=["rides"])

RIDE_STATUSES = {"active", "full", "cancelled", "completed"}


def _get_ride_or_404(db: Session, ride_id: int) -> Ride:
    ride = db.get(Ride, ride_id)
    if ride is None:
        raise HTTPException(status_code=404, detail="Ride not found")
    return ride


@router.get("/search", response_model=list[RideOut])
def search_rides(
    from_location: Optional[str] = None,
    to_location: Optional[str] = None,
    date: Optional[date] = None,
    seats: Optional[int] = None,
    max_price_usd: Optional[float] = None,
    min_departure_hour: Optional[int] = None,
    max_departure_hour: Optional[int] = None,
    ac: Optional[bool] = None,
    smoking: Optional[bool] = None,
    gender_preference: Optional[str] = None,
    min_rating: Optional[float] = None,
    instant_book: Optional[bool] = None,
    db: Session = Depends(get_db),
):
    q = (
        db.query(Ride)
        .filter(Ride.status == "active", Ride.departure_time > datetime.now())
    )
    if from_location:
        q = q.filter(Ride.from_location.ilike(f"%{from_location}%"))
    if to_location:
        q = q.filter(Ride.to_location.ilike(f"%{to_location}%"))
    if date is not None:
        start = datetime.combine(date, time.min)
        q = q.filter(Ride.departure_time >= start, Ride.departure_time < start + timedelta(days=1))
    if max_price_usd is not None:
        q = q.filter(Ride.price_usd <= max_price_usd)
    if instant_book is not None:
        q = q.filter(Ride.instant_book == instant_book)

    rides = q.order_by(Ride.departure_time.asc()).all()

    results: list[RideOut] = []
    for ride in rides:
        hour = ride.departure_time.hour
        if min_departure_hour is not None and hour < min_departure_hour:
            continue
        if max_departure_hour is not None and hour > max_departure_hour:
            continue
        prefs = ride.preferences or {}
        if ac is not None and bool(prefs.get("ac", False)) != ac:
            continue
        if smoking is not None and bool(prefs.get("smoking", False)) != smoking:
            continue
        if gender_preference and prefs.get("gender_preference", "any") != gender_preference:
            continue
        if min_rating is not None and (ride.driver.rating or 0) < min_rating:
            continue
        out = serialize_ride(db, ride)
        if seats is not None and out.available_seats < seats:
            continue
        results.append(out)
    return results


@router.get("/mine/posts", response_model=list[MyPostOut])
def my_posted_rides(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    rides = (
        db.query(Ride)
        .filter(Ride.driver_id == user.id)
        .order_by(Ride.departure_time.desc())
        .all()
    )
    out = []
    for ride in rides:
        bookings = (
            db.query(Booking)
            .filter(Booking.ride_id == ride.id)
            .order_by(Booking.created_at.desc())
            .all()
        )
        out.append(
            MyPostOut(
                ride=serialize_ride(db, ride),
                requests=[serialize_booking(db, b) for b in bookings],
            )
        )
    return out


@router.get("/{ride_id}", response_model=RideOut)
def get_ride(ride_id: int, db: Session = Depends(get_db)):
    return serialize_ride(db, _get_ride_or_404(db, ride_id))


@router.get("/{ride_id}/similar", response_model=list[RideOut])
def similar_rides(ride_id: int, db: Session = Depends(get_db)):
    ride = _get_ride_or_404(db, ride_id)
    rides = (
        db.query(Ride)
        .filter(
            Ride.id != ride.id,
            Ride.status == "active",
            Ride.departure_time > datetime.now(),
            Ride.from_location.ilike(ride.from_location),
            Ride.to_location.ilike(ride.to_location),
        )
        .order_by(Ride.departure_time.asc())
        .limit(4)
        .all()
    )
    return [serialize_ride(db, r) for r in rides]


@router.post("", response_model=RideOut)
def create_ride(
    payload: RideCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    price_lbp, price_usd = payload.price_lbp, payload.price_usd
    if price_lbp is None and price_usd is None:
        raise HTTPException(status_code=422, detail="Provide price_lbp or price_usd")
    rate = get_exchange_rate()
    if price_lbp is None:
        price_lbp = int(round(price_usd * rate / 1000) * 1000)
    if price_usd is None:
        price_usd = round(price_lbp / rate, 2)

    ride = Ride(
        driver_id=user.id,
        from_location=payload.from_location,
        to_location=payload.to_location,
        waypoints=payload.waypoints,
        departure_time=payload.departure_time,
        duration_min=payload.duration_min or 60,
        total_seats=payload.total_seats,
        price_lbp=price_lbp,
        price_usd=price_usd,
        preferences=payload.preferences,
        instant_book=payload.instant_book,
        recurring=payload.recurring,
        status="active",
        pickup_landmark=payload.pickup_landmark,
        fuel_cost_per_seat_lbp=int(price_lbp * 0.4),
    )
    db.add(ride)
    db.commit()
    db.refresh(ride)
    return serialize_ride(db, ride)


@router.post("/{ride_id}/book", response_model=BookingOut)
def book_ride(
    ride_id: int,
    payload: BookRideIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ride = _get_ride_or_404(db, ride_id)

    if ride.driver_id == user.id:
        raise HTTPException(status_code=409, detail="You cannot book your own ride")
    if ride.status != "active":
        raise HTTPException(status_code=409, detail="Ride is not available for booking")
    if not payload.seats:
        raise HTTPException(status_code=422, detail="Select at least one seat")
    if any(s < 0 or s >= ride.total_seats for s in payload.seats):
        raise HTTPException(status_code=422, detail="Invalid seat index")

    taken = set(seats_taken_for(db, ride))
    if taken.intersection(payload.seats):
        raise HTTPException(status_code=409, detail="One or more seats are already taken")
    if len(taken) + len(set(payload.seats)) > ride.total_seats:
        raise HTTPException(status_code=409, detail="Not enough seats available")

    booking = Booking(
        ride_id=ride.id,
        passenger_id=user.id,
        seats=sorted(set(payload.seats)),
        pickup_waypoint=payload.pickup_waypoint,
        status="confirmed" if ride.instant_book else "pending",
    )
    db.add(booking)
    db.flush()

    if len(taken) + len(set(payload.seats)) >= ride.total_seats:
        ride.status = "full"

    # Auto-create a conversation between passenger and driver for this ride.
    convo = (
        db.query(Conversation)
        .filter(
            Conversation.ride_id == ride.id,
            ((Conversation.user_a_id == user.id) & (Conversation.user_b_id == ride.driver_id))
            | ((Conversation.user_a_id == ride.driver_id) & (Conversation.user_b_id == user.id)),
        )
        .first()
    )
    if convo is None:
        convo = Conversation(ride_id=ride.id, user_a_id=user.id, user_b_id=ride.driver_id)
        db.add(convo)
        db.flush()
        db.add(
            Message(
                conversation_id=convo.id,
                sender_id=user.id,
                content=f"Booked {len(set(payload.seats))} seat(s) – see you at {payload.pickup_waypoint}!",
            )
        )

    db.commit()
    db.refresh(booking)
    return serialize_booking(db, booking)


@router.put("/{ride_id}/status", response_model=RideOut)
def update_ride_status(
    ride_id: int,
    payload: StatusUpdateIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ride = _get_ride_or_404(db, ride_id)
    if ride.driver_id != user.id:
        raise HTTPException(status_code=403, detail="Only the driver can update this ride")
    if payload.status not in RIDE_STATUSES:
        raise HTTPException(status_code=422, detail=f"Invalid status. Allowed: {sorted(RIDE_STATUSES)}")
    ride.status = payload.status
    db.commit()
    db.refresh(ride)
    return serialize_ride(db, ride)
