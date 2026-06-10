"""Misc public routes: popular routes, exchange rate, today's stats."""
from datetime import date, datetime, time, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Booking, Ride, User
from ..schemas import ExchangeRateOut, PopularRoute, StatsToday
from ..serializers import get_exchange_rate

router = APIRouter(tags=["misc"])


@router.get("/routes/popular", response_model=list[PopularRoute])
def popular_routes(db: Session = Depends(get_db)):
    rows = (
        db.query(
            Ride.from_location,
            Ride.to_location,
            func.count(Ride.id).label("rides_count"),
            func.avg(Ride.price_usd).label("avg_price_usd"),
        )
        .group_by(Ride.from_location, Ride.to_location)
        .order_by(func.count(Ride.id).desc())
        .limit(6)
        .all()
    )
    return [
        PopularRoute(
            from_location=r.from_location,
            to_location=r.to_location,
            rides_count=r.rides_count,
            avg_price_usd=round(float(r.avg_price_usd or 0), 2),
        )
        for r in rows
    ]


@router.get("/exchange-rate", response_model=ExchangeRateOut)
def exchange_rate():
    return ExchangeRateOut(usd_to_lbp=get_exchange_rate(), updated_at=datetime.now())


@router.get("/stats/today", response_model=StatsToday)
def stats_today(db: Session = Depends(get_db)):
    start = datetime.combine(date.today(), time.min)
    end = start + timedelta(days=1)

    # "Shared today" includes rides already completed earlier in the day.
    rides_today = (
        db.query(func.count(Ride.id))
        .filter(
            Ride.status.in_(["active", "full", "completed"]),
            Ride.departure_time >= start,
            Ride.departure_time < end,
        )
        .scalar()
        or 0
    )
    bookings_today = (
        db.query(Booking)
        .join(Ride, Booking.ride_id == Ride.id)
        .filter(
            Booking.status.in_(["confirmed", "pending"]),
            Ride.departure_time >= start,
            Ride.departure_time < end,
        )
        .all()
    )
    seats_shared = sum(len(b.seats or []) for b in bookings_today)
    total_users = db.query(func.count(User.id)).scalar() or 0

    return StatsToday(rides_today=rides_today, seats_shared=seats_shared, total_users=total_users)
