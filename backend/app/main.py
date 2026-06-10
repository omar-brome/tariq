"""Tariq — Lebanese carpooling app backend."""
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (register models with Base before create_all)
from .database import Base, SessionLocal, engine
from .routers import admin as admin_router
from .routers import auth as auth_router
from .routers import bookings as bookings_router
from .routers import locations as locations_router
from .routers import messages as messages_router
from .routers import misc as misc_router
from .routers import reviews as reviews_router
from .routers import rides as rides_router
from .routers import users as users_router
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Tariq API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")
api.include_router(auth_router.router)
api.include_router(rides_router.router)
api.include_router(bookings_router.router)
api.include_router(reviews_router.router)
api.include_router(users_router.router)
api.include_router(messages_router.router)
api.include_router(locations_router.router)
api.include_router(misc_router.router)
api.include_router(admin_router.router)
app.include_router(api)


@app.get("/")
def root():
    return {"app": "Tariq API", "docs": "/docs", "api": "/api"}
