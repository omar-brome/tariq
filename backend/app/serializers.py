"""Shared serialization helpers (computed response shapes) and small utilities."""
import os
from datetime import timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from .models import Booking, Review, Ride, User
from .schemas import BookingOut, ReviewOut, RideOut, TrafficDelay, UserBrief, UserFull

RATING_DIMENSIONS = ["punctuality", "cleanliness", "communication", "driving"]

# Lebanese rush-hour choke points: waypoint name substring -> delay minutes
TRAFFIC_RULES = [("Khalde", 20), ("Cola", 15)]


def get_exchange_rate() -> int:
    return int(os.environ.get("EXCHANGE_RATE", "89500"))


def compute_traffic_delays(ride: Ride) -> list[dict]:
    """Rush hour (6-9 and 16-19) delays at Khalde / Cola waypoints."""
    hour = ride.departure_time.hour
    if not (6 <= hour <= 9 or 16 <= hour <= 19):
        return []
    delays = []
    for wp in ride.waypoints or []:
        name = (wp.get("name") or "") if isinstance(wp, dict) else ""
        for key, minutes in TRAFFIC_RULES:
            if key.lower() in name.lower():
                delays.append({"point": key, "minutes": minutes})
    return delays


def seats_taken_for(db: Session, ride: Ride) -> list[int]:
    """Seat indices occupied by confirmed + pending bookings."""
    bookings = (
        db.query(Booking)
        .filter(Booking.ride_id == ride.id, Booking.status.in_(["confirmed", "pending"]))
        .all()
    )
    taken: set[int] = set()
    for b in bookings:
        taken.update(int(s) for s in (b.seats or []))
    return sorted(taken)


def serialize_ride(db: Session, ride: Ride) -> RideOut:
    taken = seats_taken_for(db, ride)
    delays = compute_traffic_delays(ride)
    delay_total = sum(d["minutes"] for d in delays)
    duration = ride.duration_min or 60
    return RideOut(
        id=ride.id,
        driver=UserBrief.model_validate(ride.driver),
        from_location=ride.from_location,
        to_location=ride.to_location,
        waypoints=ride.waypoints or [],
        departure_time=ride.departure_time,
        estimated_arrival=ride.departure_time + timedelta(minutes=duration + delay_total),
        duration_min=duration,
        total_seats=ride.total_seats,
        seats_taken=taken,
        available_seats=max(ride.total_seats - len(taken), 0),
        price_lbp=ride.price_lbp,
        price_usd=ride.price_usd,
        preferences=ride.preferences or {},
        instant_book=ride.instant_book,
        recurring=ride.recurring,
        status=ride.status,
        pickup_landmark=ride.pickup_landmark,
        fuel_cost_per_seat_lbp=ride.fuel_cost_per_seat_lbp,
        traffic_delays=[TrafficDelay(**d) for d in delays],
    )


def serialize_booking(db: Session, booking: Booking) -> BookingOut:
    return BookingOut(
        id=booking.id,
        ride=serialize_ride(db, booking.ride),
        passenger=UserBrief.model_validate(booking.passenger),
        seats=[int(s) for s in (booking.seats or [])],
        pickup_waypoint=booking.pickup_waypoint,
        status=booking.status,
        created_at=booking.created_at,
    )


def serialize_review(review: Review) -> ReviewOut:
    return ReviewOut(
        id=review.id,
        reviewer=UserBrief.model_validate(review.reviewer),
        rating=review.rating,
        comment=review.comment or "",
        tags=list(review.tags or []),
        created_at=review.created_at,
    )


def serialize_user_full(db: Session, user: User) -> UserFull:
    out = UserFull.model_validate(user)
    out.reviews_count = (
        db.query(func.count(Review.id)).filter(Review.reviewee_id == user.id).scalar() or 0
    )
    return out


def recompute_user_rating(db: Session, user: User) -> None:
    """Recompute overall rating (avg of reviews) and per-dimension breakdown.

    For each dimension, average the rating of reviews tagged with it;
    fall back to the overall average when no review carries that tag.
    """
    reviews = db.query(Review).filter(Review.reviewee_id == user.id).all()
    if not reviews:
        return
    overall = sum(r.rating for r in reviews) / len(reviews)
    breakdown = {}
    for dim in RATING_DIMENSIONS:
        tagged = [r.rating for r in reviews if dim in (r.tags or [])]
        breakdown[dim] = round(sum(tagged) / len(tagged), 2) if tagged else round(overall, 2)
    user.rating = round(overall, 2)
    user.rating_breakdown = breakdown
