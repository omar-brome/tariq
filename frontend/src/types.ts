export interface UserBrief {
  id: number;
  name: string;
  profile_pic: string;
  rating: number;
  rides_count: number;
  verified_phone: boolean;
  verified_id: boolean;
  verified_facebook: boolean;
  car_model: string | null;
  car_color: string | null;
  mutual_friends: number;
}

export interface RatingBreakdown {
  punctuality: number;
  cleanliness: number;
  communication: number;
  driving: number;
}

export interface UserFull extends UserBrief {
  phone: string;
  bio: string | null;
  preferred_language: "en" | "ar";
  is_admin: boolean;
  created_at: string;
  rating_breakdown: RatingBreakdown;
  reviews_count: number;
}

export interface Waypoint {
  name: string;
  name_ar: string;
  lat: number;
  lng: number;
  offset_min: number;
}

export interface RidePreferences {
  ac: boolean;
  music: boolean;
  smoking: boolean;
  gender_preference: "any" | "women_only";
  luggage: boolean;
}

export interface TrafficDelay {
  point: string;
  minutes: number;
}

export interface Ride {
  id: number;
  driver: UserBrief;
  from_location: string;
  to_location: string;
  waypoints: Waypoint[];
  departure_time: string;
  estimated_arrival: string;
  duration_min: number;
  total_seats: number;
  seats_taken: number[];
  available_seats: number;
  price_lbp: number;
  price_usd: number;
  preferences: RidePreferences;
  instant_book: boolean;
  recurring: "none" | "daily" | "weekly";
  status: "active" | "full" | "cancelled" | "completed";
  pickup_landmark: string | null;
  fuel_cost_per_seat_lbp: number;
  traffic_delays: TrafficDelay[];
}

export interface Booking {
  id: number;
  ride: Ride;
  passenger: UserBrief;
  seats: number[];
  pickup_waypoint: string;
  status: "pending" | "confirmed" | "cancelled";
  created_at: string;
}

export interface Review {
  id: number;
  reviewer: UserBrief;
  rating: number;
  comment: string;
  tags: string[];
  created_at: string;
}

export interface Conversation {
  id: number;
  ride_id: number;
  ride_summary: {
    from_location: string;
    to_location: string;
    departure_time: string;
  };
  other_user: UserBrief;
  last_message: { content: string; created_at: string; sender_id: number } | null;
  unread_count: number;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface LocationItem {
  id: number;
  name_en: string;
  name_ar: string;
  region: string;
  lat: number;
  lng: number;
}

export interface PopularRoute {
  from_location: string;
  to_location: string;
  rides_count: number;
  avg_price_usd: number;
}

export interface RidePost {
  ride: Ride;
  requests: Booking[];
}
