"""All SQLAlchemy models for Tariq."""
from datetime import datetime
from typing import Optional

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base


def _default_rating_breakdown() -> dict:
    return {"punctuality": 5.0, "cleanliness": 5.0, "communication": 5.0, "driving": 5.0}


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    profile_pic: Mapped[Optional[str]] = mapped_column(String(255), default=None)
    bio: Mapped[str] = mapped_column(Text, default="")
    rating: Mapped[float] = mapped_column(Float, default=5.0)
    rides_count: Mapped[int] = mapped_column(Integer, default=0)
    verified_phone: Mapped[bool] = mapped_column(Boolean, default=False)
    verified_id: Mapped[bool] = mapped_column(Boolean, default=False)
    verified_facebook: Mapped[bool] = mapped_column(Boolean, default=False)
    mutual_friends: Mapped[int] = mapped_column(Integer, default=0)
    preferred_language: Mapped[str] = mapped_column(String(4), default="en")  # 'en' | 'ar'
    car_model: Mapped[Optional[str]] = mapped_column(String(120), default=None)
    car_color: Mapped[Optional[str]] = mapped_column(String(60), default=None)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    # {punctuality, cleanliness, communication, driving} each 0-5 float
    rating_breakdown: Mapped[dict] = mapped_column(JSON, default=_default_rating_breakdown)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    rides: Mapped[list["Ride"]] = relationship(back_populates="driver")


class Ride(Base):
    __tablename__ = "rides"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    from_location: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    to_location: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    # list of {"name", "name_ar", "lat", "lng", "offset_min"}
    waypoints: Mapped[list] = mapped_column(JSON, default=list)
    departure_time: Mapped[datetime] = mapped_column(DateTime, index=True, nullable=False)
    duration_min: Mapped[int] = mapped_column(Integer, default=60)
    total_seats: Mapped[int] = mapped_column(Integer, default=3)  # 1-4
    price_lbp: Mapped[int] = mapped_column(Integer, default=0)
    price_usd: Mapped[float] = mapped_column(Float, default=0.0)
    # {ac, music, smoking, gender_preference: 'any'|'women_only', luggage}
    preferences: Mapped[dict] = mapped_column(JSON, default=dict)
    instant_book: Mapped[bool] = mapped_column(Boolean, default=False)
    recurring: Mapped[str] = mapped_column(String(12), default="none")  # 'none'|'daily'|'weekly'
    status: Mapped[str] = mapped_column(String(12), default="active", index=True)  # active|full|cancelled|completed
    pickup_landmark: Mapped[Optional[str]] = mapped_column(String(255), default=None)
    fuel_cost_per_seat_lbp: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    driver: Mapped[User] = relationship(back_populates="rides")
    bookings: Mapped[list["Booking"]] = relationship(back_populates="ride")


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    ride_id: Mapped[int] = mapped_column(ForeignKey("rides.id"), index=True, nullable=False)
    passenger_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    seats: Mapped[list] = mapped_column(JSON, default=list)  # list of seat indices 0-3
    pickup_waypoint: Mapped[Optional[str]] = mapped_column(String(120), default=None)
    status: Mapped[str] = mapped_column(String(12), default="pending")  # pending|confirmed|cancelled
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    ride: Mapped[Ride] = relationship(back_populates="bookings")
    passenger: Mapped[User] = relationship()


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    reviewer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    reviewee_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    ride_id: Mapped[Optional[int]] = mapped_column(ForeignKey("rides.id"), default=None)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-5
    comment: Mapped[str] = mapped_column(Text, default="")
    # subset of: punctuality / cleanliness / communication / driving
    tags: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    reviewer: Mapped[User] = relationship(foreign_keys=[reviewer_id])
    reviewee: Mapped[User] = relationship(foreign_keys=[reviewee_id])


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    ride_id: Mapped[int] = mapped_column(ForeignKey("rides.id"), index=True, nullable=False)
    user_a_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    user_b_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    ride: Mapped[Ride] = relationship()
    user_a: Mapped[User] = relationship(foreign_keys=[user_a_id])
    user_b: Mapped[User] = relationship(foreign_keys=[user_b_id])
    messages: Mapped[list["Message"]] = relationship(back_populates="conversation")


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("conversations.id"), index=True, nullable=False)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    read_at: Mapped[Optional[datetime]] = mapped_column(DateTime, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    conversation: Mapped[Conversation] = relationship(back_populates="messages")
    sender: Mapped[User] = relationship()


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name_en: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    name_ar: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    region: Mapped[str] = mapped_column(String(60), default="")
    lat: Mapped[float] = mapped_column(Float, default=0.0)
    lng: Mapped[float] = mapped_column(Float, default=0.0)
    popularity: Mapped[int] = mapped_column(Integer, default=0)
