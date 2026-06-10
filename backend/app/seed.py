# -*- coding: utf-8 -*-
"""Idempotent seeder for Tariq demo data (Lebanese context).

Runs automatically on startup when the User table is empty.
Also runnable directly:  python -m app.seed
"""
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from .models import Booking, Conversation, Location, Message, Review, Ride, User
from .serializers import recompute_user_rating

try:
    from seeds.lebanese_locations import LOCATIONS
except ImportError:  # pragma: no cover - fallback when cwd isn't backend/
    import sys
    from pathlib import Path

    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from seeds.lebanese_locations import LOCATIONS

EXCHANGE_RATE = 89500


def _lbp(usd: float) -> int:
    """USD -> LBP rounded to the nearest 1000."""
    return int(round(usd * EXCHANGE_RATE / 1000.0) * 1000)


# --------------------------------------------------------------- waypoints

SAIDA_TO_BEIRUT_WP = [
    {"name": "Saida", "name_ar": "صيدا", "lat": 33.5571, "lng": 35.3729, "offset_min": 0},
    {"name": "Sidon Bridge", "name_ar": "جسر صيدا", "lat": 33.5790, "lng": 35.3850, "offset_min": 5},
    {"name": "Jiyeh", "name_ar": "الجية", "lat": 33.6430, "lng": 35.4080, "offset_min": 20},
    {"name": "Khalde", "name_ar": "خلدة", "lat": 33.7800, "lng": 35.4700, "offset_min": 35},
    {"name": "Cola", "name_ar": "الكولا", "lat": 33.8745, "lng": 35.4975, "offset_min": 45},
    {"name": "Hamra", "name_ar": "الحمرا", "lat": 33.8965, "lng": 35.4815, "offset_min": 60},
]

BEIRUT_TO_SAIDA_WP = [
    {"name": "Hamra", "name_ar": "الحمرا", "lat": 33.8965, "lng": 35.4815, "offset_min": 0},
    {"name": "Cola", "name_ar": "الكولا", "lat": 33.8745, "lng": 35.4975, "offset_min": 15},
    {"name": "Khalde", "name_ar": "خلدة", "lat": 33.7800, "lng": 35.4700, "offset_min": 25},
    {"name": "Jiyeh", "name_ar": "الجية", "lat": 33.6430, "lng": 35.4080, "offset_min": 40},
    {"name": "Sidon Bridge", "name_ar": "جسر صيدا", "lat": 33.5790, "lng": 35.3850, "offset_min": 55},
    {"name": "Saida", "name_ar": "صيدا", "lat": 33.5571, "lng": 35.3729, "offset_min": 60},
]

TRIPOLI_TO_BEIRUT_WP = [
    {"name": "Tripoli", "name_ar": "طرابلس", "lat": 34.4367, "lng": 35.8497, "offset_min": 0},
    {"name": "Batroun", "name_ar": "البترون", "lat": 34.2553, "lng": 35.6580, "offset_min": 25},
    {"name": "Jbeil", "name_ar": "جبيل", "lat": 34.1230, "lng": 35.6519, "offset_min": 40},
    {"name": "Jounieh", "name_ar": "جونية", "lat": 33.9808, "lng": 35.6178, "offset_min": 55},
    {"name": "Beirut", "name_ar": "بيروت", "lat": 33.8938, "lng": 35.5018, "offset_min": 80},
]

BEIRUT_TO_TRIPOLI_WP = [
    {"name": "Beirut", "name_ar": "بيروت", "lat": 33.8938, "lng": 35.5018, "offset_min": 0},
    {"name": "Jounieh", "name_ar": "جونية", "lat": 33.9808, "lng": 35.6178, "offset_min": 25},
    {"name": "Jbeil", "name_ar": "جبيل", "lat": 34.1230, "lng": 35.6519, "offset_min": 40},
    {"name": "Batroun", "name_ar": "البترون", "lat": 34.2553, "lng": 35.6580, "offset_min": 55},
    {"name": "Tripoli", "name_ar": "طرابلس", "lat": 34.4367, "lng": 35.8497, "offset_min": 80},
]

JOUNIEH_TO_BEIRUT_WP = [
    {"name": "Jounieh", "name_ar": "جونية", "lat": 33.9808, "lng": 35.6178, "offset_min": 0},
    {"name": "Dbayeh", "name_ar": "ضبية", "lat": 33.9270, "lng": 35.5860, "offset_min": 12},
    {"name": "Antelias", "name_ar": "أنطلياس", "lat": 33.9140, "lng": 35.5860, "offset_min": 18},
    {"name": "Dora", "name_ar": "الدورة", "lat": 33.8930, "lng": 35.5560, "offset_min": 25},
    {"name": "Hamra", "name_ar": "الحمرا", "lat": 33.8965, "lng": 35.4815, "offset_min": 40},
]

BEIRUT_TO_JOUNIEH_WP = [
    {"name": "Hamra", "name_ar": "الحمرا", "lat": 33.8965, "lng": 35.4815, "offset_min": 0},
    {"name": "Dora", "name_ar": "الدورة", "lat": 33.8930, "lng": 35.5560, "offset_min": 15},
    {"name": "Dbayeh", "name_ar": "ضبية", "lat": 33.9270, "lng": 35.5860, "offset_min": 25},
    {"name": "Jounieh", "name_ar": "جونية", "lat": 33.9808, "lng": 35.6178, "offset_min": 40},
]

PICKUP_LANDMARKS = [
    "near Spinneys Saida",
    "Saida old souk entrance",
    "next to Bourj el Barajneh roundabout",
    "Cola intersection, under the bridge",
    "Hamra main street, in front of Costa",
]


def _seed_locations(db: Session) -> None:
    for loc in LOCATIONS:
        db.add(Location(**loc))


def _seed_users(db: Session) -> list[User]:
    now = datetime.now()
    data = [
        # name, phone, car_model, car_color, rating, rides_count, (vphone, vid, vfb), mutual, lang, is_admin, img, bio
        ("Rami Khoury", "+961 3 100 100", "2019 Toyota Corolla", "White", 4.8, 230, (True, True, True), 3, "en", True,
         12, "Daily Saida–Hamra commuter for 6 years. I leave 7:00 sharp, AC always on. Tariq admin."),
        ("Nour Haddad", "+961 3 200 200", "2021 Kia Cerato", "Silver", 4.9, 120, (True, True, False), 5, "en", False,
         47, "Marketing manager in Achrafieh, originally from Saida. Good playlists and better company."),
        ("Elie Aoun", "+961 3 300 300", "2017 Honda Civic", "Black", 4.5, 85, (True, False, True), 2, "en", False,
         33, "Engineer in Dbayeh, based in Jounieh. I take the coastal highway every morning."),
        ("Fatima Zein", "+961 3 400 400", "2020 Hyundai Accent", "Blue", 4.7, 95, (True, True, False), 4, "ar", False,
         45, "أم لطفلين، بروح عالجامعة اللبنانية كل يوم الصبح. سيارتي نظيفة وممنوع التدخين."),
        ("Georges Sleiman", "+961 3 500 500", "2018 Mercedes C-Class", "Grey", 4.6, 150, (True, True, True), 1, "en", False,
         53, "Tripoli–Beirut twice a week for work. Coffee thermos always full, yalla."),
        ("Maya Fares", "+961 3 600 600", "2016 Toyota Corolla", "Red", 4.4, 60, (True, False, False), 0, "en", False,
         26, "AUB student, I drive up from Saida Sunday to Thursday. Early bird commute."),
        ("Hassan Mansour", "+961 70 700 700", "2015 Honda Civic", "White", 4.2, 45, (True, False, True), 2, "ar", False,
         15, "شغال بالكولا، بنزل كل يوم من النبطية عبر صيدا. الطريق طويلة بس الرفقة بتقصرها."),
        ("Carole Abou Jaoude", "+961 71 800 800", "2020 Kia Cerato", "Beige", 4.85, 110, (True, True, True), 5, "en", False,
         44, "Broummana girl working in Hamra. I hate driving alone — sharing is caring!"),
        ("Omar Itani", "+961 76 900 900", None, None, 4.3, 15, (True, False, False), 1, "en", False,
         68, "New to carpooling. I usually ride along to Beirut for work, quiet passenger."),
        ("Rita Gemayel", "+961 81 010 010", None, None, 4.6, 25, (True, False, True), 3, "en", False,
         31, "Bikfaya to Beirut most mornings, happy to share fuel costs and stories."),
    ]
    users = []
    for i, (name, phone, car, color, rating, rides, (vp, vi, vf), mutual, lang, admin, img, bio) in enumerate(data):
        users.append(
            User(
                name=name,
                phone=phone,
                profile_pic=f"https://i.pravatar.cc/150?img={img}",
                bio=bio,
                rating=rating,
                rides_count=rides,
                verified_phone=vp,
                verified_id=vi,
                verified_facebook=vf,
                mutual_friends=mutual,
                preferred_language=lang,
                car_model=car,
                car_color=color,
                is_admin=admin,
                rating_breakdown={
                    "punctuality": rating, "cleanliness": rating,
                    "communication": rating, "driving": rating,
                },
                created_at=now - timedelta(days=200 - i * 17),
            )
        )
    db.add_all(users)
    db.flush()
    return users


def _seed_rides(db: Session, users: list[User]) -> tuple[list[Ride], list[Ride], list[Ride]]:
    """20 Saida<->Beirut rides + 3 Tripoli<->Beirut + 2 Jounieh<->Beirut."""
    rami, nour, elie, fatima, georges, maya, hassan, carole = users[:8]
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)

    hours = [6, 7, 8, 12, 17, 18, 19]
    sb_drivers = [rami, nour, fatima, maya, hassan, carole]
    prices = [3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0]
    durations = [60, 65, 70, 75]
    seats_cycle = [4, 3, 4, 3, 2]
    prefs_cycle = [
        {"ac": True, "music": True, "smoking": False, "gender_preference": "any", "luggage": True},
        {"ac": True, "music": False, "smoking": False, "gender_preference": "any", "luggage": True},
        {"ac": True, "music": True, "smoking": False, "gender_preference": "women_only", "luggage": False},
        {"ac": False, "music": True, "smoking": True, "gender_preference": "any", "luggage": True},
        {"ac": True, "music": False, "smoking": False, "gender_preference": "any", "luggage": False},
    ]
    instant_cycle = [True, False, True, True, False]

    saida_rides: list[Ride] = []
    for i in range(20):
        day = 1 + i % 4
        hour = hours[i % len(hours)]
        usd = prices[i % len(prices)]
        to_beirut = i % 2 == 0
        driver = sb_drivers[i % len(sb_drivers)]
        prefs = dict(prefs_cycle[i % len(prefs_cycle)])
        # women_only only makes sense for the women drivers in the seed
        if prefs["gender_preference"] == "women_only" and driver not in (fatima, carole, nour, maya):
            prefs["gender_preference"] = "any"
        ride = Ride(
            driver_id=driver.id,
            from_location="Saida" if to_beirut else "Beirut",
            to_location="Beirut" if to_beirut else "Saida",
            waypoints=SAIDA_TO_BEIRUT_WP if to_beirut else BEIRUT_TO_SAIDA_WP,
            departure_time=today + timedelta(days=day, hours=hour),
            duration_min=durations[i % len(durations)],
            total_seats=seats_cycle[i % len(seats_cycle)],
            price_lbp=_lbp(usd),
            price_usd=usd,
            preferences=prefs,
            instant_book=instant_cycle[i % len(instant_cycle)],
            recurring="daily" if (hour == 7 and to_beirut) else "none",
            status="active",
            pickup_landmark=PICKUP_LANDMARKS[i % len(PICKUP_LANDMARKS)],
            fuel_cost_per_seat_lbp=int(_lbp(usd) * 0.4),
        )
        saida_rides.append(ride)

    # Rides used by seeded bookings need known seat counts / instant flags.
    saida_rides[0].total_seats = 4   # Rami, day+1 06:00 Saida->Beirut, 3/4 booked
    saida_rides[0].instant_book = True
    saida_rides[1].instant_book = False  # Nour, Beirut->Saida — pending request
    saida_rides[2].total_seats = 4   # Fatima
    saida_rides[4].total_seats = 2   # Hassan — will become full
    saida_rides[6].total_seats = 4   # Rami, day+3

    tripoli_rides = [
        Ride(
            driver_id=georges.id, from_location="Tripoli", to_location="Beirut",
            waypoints=TRIPOLI_TO_BEIRUT_WP,
            departure_time=today + timedelta(days=1, hours=8),
            duration_min=85, total_seats=4, price_lbp=_lbp(6.0), price_usd=6.0,
            preferences={"ac": True, "music": True, "smoking": False, "gender_preference": "any", "luggage": True},
            instant_book=True, recurring="none", status="active",
            pickup_landmark="Tripoli, Al Tall square clock tower",
            fuel_cost_per_seat_lbp=int(_lbp(6.0) * 0.4),
        ),
        Ride(
            driver_id=georges.id, from_location="Tripoli", to_location="Beirut",
            waypoints=TRIPOLI_TO_BEIRUT_WP,
            departure_time=today + timedelta(days=3, hours=7),
            duration_min=90, total_seats=3, price_lbp=_lbp(5.5), price_usd=5.5,
            preferences={"ac": True, "music": False, "smoking": False, "gender_preference": "any", "luggage": True},
            instant_book=False, recurring="weekly", status="active",
            pickup_landmark="Tripoli, Al Tall square clock tower",
            fuel_cost_per_seat_lbp=int(_lbp(5.5) * 0.4),
        ),
        Ride(
            driver_id=georges.id, from_location="Beirut", to_location="Tripoli",
            waypoints=BEIRUT_TO_TRIPOLI_WP,
            departure_time=today + timedelta(days=1, hours=18),
            duration_min=85, total_seats=4, price_lbp=_lbp(6.0), price_usd=6.0,
            preferences={"ac": True, "music": True, "smoking": False, "gender_preference": "any", "luggage": True},
            instant_book=True, recurring="none", status="active",
            pickup_landmark="Mar Mikhael, train station parking",
            fuel_cost_per_seat_lbp=int(_lbp(6.0) * 0.4),
        ),
    ]

    jounieh_rides = [
        Ride(
            driver_id=elie.id, from_location="Jounieh", to_location="Beirut",
            waypoints=JOUNIEH_TO_BEIRUT_WP,
            departure_time=today + timedelta(days=1, hours=7),
            duration_min=40, total_seats=3, price_lbp=_lbp(3.0), price_usd=3.0,
            preferences={"ac": True, "music": True, "smoking": False, "gender_preference": "any", "luggage": False},
            instant_book=False, recurring="daily", status="active",
            pickup_landmark="Jounieh old souk parking",
            fuel_cost_per_seat_lbp=int(_lbp(3.0) * 0.4),
        ),
        Ride(
            driver_id=elie.id, from_location="Beirut", to_location="Jounieh",
            waypoints=BEIRUT_TO_JOUNIEH_WP,
            departure_time=today + timedelta(days=1, hours=17),
            duration_min=45, total_seats=3, price_lbp=_lbp(3.5), price_usd=3.5,
            preferences={"ac": True, "music": True, "smoking": False, "gender_preference": "any", "luggage": False},
            instant_book=True, recurring="none", status="active",
            pickup_landmark="Hamra main street, in front of Costa",
            fuel_cost_per_seat_lbp=int(_lbp(3.5) * 0.4),
        ),
    ]

    db.add_all(saida_rides + tripoli_rides + jounieh_rides)
    db.flush()
    return saida_rides, tripoli_rides, jounieh_rides


def _seed_bookings(db, users, saida_rides, tripoli_rides, jounieh_rides) -> list[Booking]:
    rami, nour, elie, fatima, georges, maya, hassan, carole, omar, rita = users
    now = datetime.now()
    bookings = [
        # Rami's morning ride: 3 of 4 seats gone (nearly full)
        Booking(ride_id=saida_rides[0].id, passenger_id=omar.id, seats=[0],
                pickup_waypoint="Saida", status="confirmed", created_at=now - timedelta(hours=30)),
        Booking(ride_id=saida_rides[0].id, passenger_id=rita.id, seats=[1, 2],
                pickup_waypoint="Khalde", status="confirmed", created_at=now - timedelta(hours=22)),
        # Pending request on Nour's return ride
        Booking(ride_id=saida_rides[1].id, passenger_id=hassan.id, seats=[0],
                pickup_waypoint="Cola", status="pending", created_at=now - timedelta(hours=8)),
        # Fatima's ride: two seats confirmed + Rami riding as a passenger
        Booking(ride_id=saida_rides[2].id, passenger_id=maya.id, seats=[0, 1],
                pickup_waypoint="Sidon Bridge", status="confirmed", created_at=now - timedelta(hours=15)),
        Booking(ride_id=saida_rides[2].id, passenger_id=rami.id, seats=[2],
                pickup_waypoint="Saida", status="confirmed", created_at=now - timedelta(hours=10)),
        # Hassan's 2-seater becomes completely full
        Booking(ride_id=saida_rides[4].id, passenger_id=nour.id, seats=[0, 1],
                pickup_waypoint="Khalde", status="confirmed", created_at=now - timedelta(hours=40)),
        # Carole on Rami's evening ride back to Saida
        Booking(ride_id=saida_rides[6].id, passenger_id=carole.id, seats=[3],
                pickup_waypoint="Cola", status="confirmed", created_at=now - timedelta(hours=5)),
        # Tripoli + Jounieh corridors
        Booking(ride_id=tripoli_rides[0].id, passenger_id=omar.id, seats=[2],
                pickup_waypoint="Batroun", status="confirmed", created_at=now - timedelta(hours=12)),
        Booking(ride_id=jounieh_rides[0].id, passenger_id=rita.id, seats=[0],
                pickup_waypoint="Jounieh", status="pending", created_at=now - timedelta(hours=3)),
    ]
    db.add_all(bookings)
    saida_rides[4].status = "full"
    db.flush()
    return bookings


def _seed_today_rides(db, users) -> None:
    """Rides from earlier TODAY (completed, with confirmed bookings) so the
    landing-page "shared today" counters are alive at any hour, plus one
    active ride tonight when the clock allows."""
    rami, nour, elie, fatima, georges, maya, hassan, carole, omar, rita = users
    now = datetime.now()
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    spec = [
        (rami, 6, True, 3.5, [(omar, [0]), (rita, [1, 2])]),
        (fatima, 7, True, 4.0, [(maya, [0]), (hassan, [1])]),
        (nour, 8, False, 4.0, [(carole, [0, 1]), (rami, [2])]),
        (hassan, 12, True, 3.0, [(georges, [2])]),
    ]
    for driver, hour, to_beirut, usd, passengers in spec:
        departure = today + timedelta(hours=hour)
        ride = Ride(
            driver_id=driver.id,
            from_location="Saida" if to_beirut else "Beirut",
            to_location="Beirut" if to_beirut else "Saida",
            waypoints=SAIDA_TO_BEIRUT_WP if to_beirut else BEIRUT_TO_SAIDA_WP,
            departure_time=departure,
            duration_min=65,
            total_seats=4,
            price_lbp=_lbp(usd),
            price_usd=usd,
            preferences={"ac": True, "music": True, "smoking": False,
                         "gender_preference": "any", "luggage": True},
            instant_book=True,
            recurring="none",
            status="completed" if departure < now else "active",
            pickup_landmark=PICKUP_LANDMARKS[hour % len(PICKUP_LANDMARKS)],
            fuel_cost_per_seat_lbp=int(_lbp(usd) * 0.4),
        )
        db.add(ride)
        db.flush()
        for passenger, seats in passengers:
            db.add(Booking(
                ride_id=ride.id, passenger_id=passenger.id, seats=seats,
                pickup_waypoint=ride.waypoints[0]["name"],
                status="confirmed",
                created_at=departure - timedelta(hours=10),
            ))

    # One bookable ride still ahead today, if there's road left in the day.
    tonight = now.replace(minute=0, second=0, microsecond=0) + timedelta(hours=2)
    if tonight.date() == now.date():
        db.add(Ride(
            driver_id=carole.id, from_location="Saida", to_location="Beirut",
            waypoints=SAIDA_TO_BEIRUT_WP, departure_time=tonight,
            duration_min=65, total_seats=3, price_lbp=_lbp(4.0), price_usd=4.0,
            preferences={"ac": True, "music": True, "smoking": False,
                         "gender_preference": "any", "luggage": True},
            instant_book=True, recurring="none", status="active",
            pickup_landmark="near Spinneys Saida",
            fuel_cost_per_seat_lbp=int(_lbp(4.0) * 0.4),
        ))
    db.flush()


def _seed_conversations(db, users, saida_rides, jounieh_rides) -> None:
    rami, nour, elie, fatima, georges, maya, hassan, carole, omar, rita = users
    now = datetime.now()

    def convo(ride, a, b, messages):
        c = Conversation(ride_id=ride.id, user_a_id=a.id, user_b_id=b.id,
                         created_at=now - timedelta(hours=messages[0][2]))
        db.add(c)
        db.flush()
        for sender, content, hours_ago, read in messages:
            db.add(Message(
                conversation_id=c.id, sender_id=sender.id, content=content,
                created_at=now - timedelta(hours=hours_ago),
                read_at=(now - timedelta(hours=max(hours_ago - 1, 0))) if read else None,
            ))

    convo(saida_rides[0], omar, rami, [
        (omar, "Booked 1 seat(s) – see you at Saida!", 30, True),
        (omar, "وين رايح بالضبط؟ بتوصلني عالحمرا؟", 29, True),
        (rami, "Eh akid, I drop everyone at Hamra main street", 28, True),
        (omar, "Perfect! Inshallah on time 😅", 27, True),
        (rami, "Always 😉 7:00 sharp from Spinneys, don't be late", 2, False),
    ])
    convo(saida_rides[0], rita, rami, [
        (rita, "Booked 2 seat(s) – see you at Khalde!", 22, True),
        (rami, "Noted! I pass Khalde around 6:35", 21, True),
        (rita, "Tmem, I'll be waiting near the gas station", 20, True),
        (rami, "5 minutes late, Khalde jam", 1, False),
    ])
    convo(saida_rides[1], hassan, nour, [
        (hassan, "Booked 1 seat(s) – see you at Cola!", 8, True),
        (hassan, "بتمرقي عالكولا أكيد؟ أنا تحت الجسر", 7, True),
        (nour, "Yes! Cola intersection, under the bridge exactly", 6, True),
        (hassan, "At the pickup point", 1, False),
    ])
    convo(saida_rides[2], maya, fatima, [
        (maya, "Booked 2 seat(s) – see you at Sidon Bridge!", 15, True),
        (fatima, "أهلا مايا! بكون عالجسر ٨:٠٥", 14, True),
        (maya, "Great, my friend is coming too, she has a small bag", 13, True),
        (fatima, "ما في مشكلة، في محل بالشنطة", 12, False),
    ])
    convo(saida_rides[6], carole, rami, [
        (carole, "Booked 1 seat(s) – see you at Cola!", 5, True),
        (rami, "Ahla! Evening traffic is wild, leave a buffer", 4, True),
        (carole, "Haha I know, Khalde at 7pm is a parking lot 😅", 3, False),
    ])
    convo(jounieh_rides[0], rita, elie, [
        (rita, "Booked 1 seat(s) – see you at Jounieh!", 3, True),
        (elie, "I'll confirm tonight, checking my schedule", 2, False),
    ])


def _seed_reviews(db, users, saida_rides, tripoli_rides, jounieh_rides) -> None:
    rami, nour, elie, fatima, georges, maya, hassan, carole, omar, rita = users
    now = datetime.now()
    r1 = saida_rides[0].id
    r2 = saida_rides[1].id
    rt = tripoli_rides[0].id
    rj = jounieh_rides[0].id

    data = [
        # reviewer, reviewee, ride_id, rating, comment, tags, days_ago
        (omar, rami, r1, 5, "AC saved us in the Khalde jam, made it to Hamra on time somehow!", ["punctuality", "driving"], 40),
        (rita, rami, r1, 5, "سواقة مرتبة وعالوقت، والسيارة نظيفة كتير", ["driving", "cleanliness", "punctuality"], 35),
        (nour, rami, r1, 4, "Great conversation, careful driver on the autostrade.", ["communication", "driving"], 28),
        (hassan, nour, r2, 5, "وصلنا قبل الوقت، وما في تدخين بالسيارة", ["punctuality", "cleanliness"], 32),
        (carole, nour, r2, 5, "Super organized, replied fast on the chat.", ["communication"], 25),
        (rami, nour, r2, 5, "Spotless Cerato and a great playlist.", ["cleanliness"], 18),
        (rita, elie, rj, 4, "Smooth ride from Jounieh, music a bit loud bas mni7.", ["driving"], 30),
        (omar, elie, rj, 4, "Punctual pickup at Dora, easy morning.", ["punctuality"], 20),
        (maya, fatima, saida_rides[2].id, 5, "أحسن سواقة عالطريق، وما بتتأخر أبداً", ["driving", "punctuality"], 26),
        (carole, fatima, saida_rides[2].id, 5, "Felt very safe, clean car, women-only ride was a plus.", ["cleanliness", "driving"], 15),
        (omar, georges, rt, 5, "Tripoli to Beirut with good coffee and zero stress.", ["communication", "driving"], 45),
        (hassan, georges, rt, 4, "Slight delay at Chekka bas overall excellent.", ["driving"], 22),
        (fatima, maya, saida_rides[3].id, 4, "بنت محترمة وسواقتها منيحة", ["driving"], 38),
        (nour, maya, saida_rides[3].id, 5, "Always on time for the morning AUB run.", ["punctuality"], 17),
        (maya, hassan, saida_rides[4].id, 4, "Honked his way through Cola like a pro 😄", ["driving"], 33),
        (georges, hassan, saida_rides[4].id, 4, "Good communication about the pickup point.", ["communication"], 21),
        (rita, carole, saida_rides[5].id, 5, "Best carpool host, even had water bottles!", ["cleanliness", "communication"], 29),
        (elie, carole, saida_rides[5].id, 5, "On time from Broummana, lovely chat.", ["punctuality", "communication"], 14),
    ]
    for reviewer, reviewee, ride_id, rating, comment, tags, days_ago in data:
        db.add(Review(
            reviewer_id=reviewer.id, reviewee_id=reviewee.id, ride_id=ride_id,
            rating=rating, comment=comment, tags=tags,
            created_at=now - timedelta(days=days_ago),
        ))
    db.flush()
    for driver in (rami, nour, elie, fatima, georges, maya, hassan, carole):
        recompute_user_rating(db, driver)


def seed_if_empty(db: Session) -> bool:
    """Seed demo data when the database has no users. Returns True if seeded."""
    if db.query(User).first() is not None:
        return False
    _seed_locations(db)
    users = _seed_users(db)
    saida_rides, tripoli_rides, jounieh_rides = _seed_rides(db, users)
    _seed_today_rides(db, users)
    _seed_bookings(db, users, saida_rides, tripoli_rides, jounieh_rides)
    _seed_conversations(db, users, saida_rides, jounieh_rides)
    _seed_reviews(db, users, saida_rides, tripoli_rides, jounieh_rides)
    db.commit()
    return True


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seeded = seed_if_empty(db)
        print("Database seeded." if seeded else "Database already has users — nothing to do.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
