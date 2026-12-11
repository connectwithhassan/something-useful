from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, SessionLocal, engine
from .routers import campaigns, dashboard, inbox, leads, orders, webhooks
from .seed import seed_initial_data
from .services.timezone_router import run_scheduler_tick

scheduler = BackgroundScheduler()


def _scheduled_pkt_job():
    db = SessionLocal()
    try:
        run_scheduler_tick(db, simulated_pkt_hour=None)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    if not scheduler.running:
        scheduler.add_job(_scheduled_pkt_job, "interval", minutes=5, id="pkt_geo_router")
        scheduler.start()
    yield
    if scheduler.running:
        scheduler.shutdown(wait=False)


app = FastAPI(
    title="Autonomous EdTech & IT Sales Engine API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router)
app.include_router(campaigns.router)
app.include_router(leads.router)
app.include_router(inbox.router)
app.include_router(orders.router)
app.include_router(webhooks.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "edtech-sales-engine"}
