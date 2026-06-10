"""All pydantic schemas (request bodies + EXACT response shapes the frontend depends on)."""
from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------- user shapes

class UserBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    profile_pic: Optional[str] = None
    rating: float
    rides_count: int
    verified_phone: bool
    verified_id: bool
    verified_facebook: bool
    car_model: Optional[str] = None
    car_color: Optional[str] = None
    mutual_friends: int


class UserFull(UserBrief):
    model_config = ConfigDict(from_attributes=True)

    phone: str
    bio: Optional[str] = ""
    preferred_language: str
    is_admin: bool
    created_at: datetime
    rating_breakdown: Dict[str, float]
    reviews_count: int = 0  # filled in by the serializer (not a column)


# ---------------------------------------------------------------- ride shapes

class TrafficDelay(BaseModel):
    point: str
    minutes: int


class RideOut(BaseModel):
    id: int
    driver: UserBrief
    from_location: str
    to_location: str
    waypoints: List[dict]
    departure_time: datetime
    estimated_arrival: datetime
    duration_min: int
    total_seats: int
    seats_taken: List[int]
    available_seats: int
    price_lbp: int
    price_usd: float
    preferences: dict
    instant_book: bool
    recurring: str
    status: str
    pickup_landmark: Optional[str] = None
    fuel_cost_per_seat_lbp: int
    traffic_delays: List[TrafficDelay]


class BookingOut(BaseModel):
    id: int
    ride: RideOut
    passenger: UserBrief
    seats: List[int]
    pickup_waypoint: Optional[str] = None
    status: str
    created_at: datetime


class MyPostOut(BaseModel):
    ride: RideOut
    requests: List[BookingOut]


# -------------------------------------------------------------- review shapes

class ReviewOut(BaseModel):
    id: int
    reviewer: UserBrief
    rating: int
    comment: str
    tags: List[str]
    created_at: datetime


# ------------------------------------------------------------ message shapes

class RideSummary(BaseModel):
    from_location: str
    to_location: str
    departure_time: datetime


class LastMessage(BaseModel):
    content: str
    created_at: datetime
    sender_id: int


class ConversationOut(BaseModel):
    id: int
    ride_id: int
    ride_summary: RideSummary
    other_user: UserBrief
    last_message: Optional[LastMessage] = None
    unread_count: int


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    sender_id: int
    content: str
    read_at: Optional[datetime] = None
    created_at: datetime


# ----------------------------------------------------------- location shapes

class LocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name_en: str
    name_ar: str
    region: str
    lat: float
    lng: float


# ----------------------------------------------------------- misc out shapes

class PopularRoute(BaseModel):
    from_location: str
    to_location: str
    rides_count: int
    avg_price_usd: float


class ExchangeRateOut(BaseModel):
    usd_to_lbp: int
    updated_at: datetime


class StatsToday(BaseModel):
    rides_today: int
    seats_shared: int
    total_users: int


class AdminOverview(BaseModel):
    total_rides: int
    total_users: int
    total_bookings: int
    active_rides: int
    route_heatmap: List[dict]
    recent_users: List[UserBrief]


# ------------------------------------------------------------- request bodies

class RequestOTPIn(BaseModel):
    phone: str


class VerifyOTPIn(BaseModel):
    phone: str
    code: str
    name: Optional[str] = None


class RideCreate(BaseModel):
    from_location: str
    to_location: str
    waypoints: List[dict] = Field(default_factory=list)
    departure_time: datetime
    duration_min: Optional[int] = None
    total_seats: int = Field(ge=1, le=4)
    price_lbp: Optional[int] = None
    price_usd: Optional[float] = None
    preferences: dict = Field(default_factory=dict)
    instant_book: bool = False
    recurring: str = "none"
    pickup_landmark: Optional[str] = None


class BookRideIn(BaseModel):
    seats: List[int]
    pickup_waypoint: str


class StatusUpdateIn(BaseModel):
    status: str


class ReviewCreate(BaseModel):
    reviewee_id: int
    ride_id: int
    rating: int = Field(ge=1, le=5)
    comment: str = ""
    tags: List[str] = Field(default_factory=list)


class MessageCreate(BaseModel):
    conversation_id: int
    content: str
