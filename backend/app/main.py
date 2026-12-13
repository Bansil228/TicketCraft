"""FastAPI application: startup, CORS and router registration."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (registers every table on Base.metadata)
from app.config import CORS_ORIGINS
from app.database import Base, engine
from app.error_handlers import register_error_handlers
from app.routers import auth, bookings, events


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Creates only the tables that are missing; existing tables and data are never touched.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="TicketCraft API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
