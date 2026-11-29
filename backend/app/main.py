from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .database import Base, engine, migrate
from .routers import admin, auth, bot, menu, orders

Base.metadata.create_all(bind=engine)  # yangi jadvallar (banners, settings, ...)
migrate()                              # eski jadvallarga yangi ustunlar

app = FastAPI(title="Lavash API")

app.include_router(auth.router)
app.include_router(menu.router)
app.include_router(orders.router)
app.include_router(bot.router)
app.include_router(admin.router)

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
admin.UPLOAD_DIR.mkdir(exist_ok=True)

app.mount("/static", StaticFiles(directory=FRONTEND), name="static")
app.mount("/uploads", StaticFiles(directory=admin.UPLOAD_DIR), name="uploads")


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(FRONTEND / "index.html")


@app.get("/admin", include_in_schema=False)
def admin_page():
    return FileResponse(FRONTEND / "admin.html")
