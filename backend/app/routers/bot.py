import hmac
import os
import secrets

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import BotAuthIn, TokenOut
from ..security import create_token, hash_password
from .auth import normalize_phone

router = APIRouter(prefix="/api/bot", tags=["bot"])


@router.post("/auth", response_model=TokenOut)
def bot_auth(
    data: BotAuthIn,
    x_bot_secret: str = Header(default=""),
    db: Session = Depends(get_db),
):
    """Telegram bot foydalanuvchi nomidan token oladi.

    Faqat BOT_SECRET ni biladigan bot chaqira oladi. Mavjud foydalanuvchi
    topilsa token beriladi, topilmasa yangi akkaunt yaratiladi.
    """
    secret = os.getenv("BOT_SECRET", "")
    if not secret:
        raise HTTPException(503, "Bot integratsiyasi o'chirilgan (BOT_SECRET yo'q)")
    if not hmac.compare_digest(x_bot_secret, secret):
        raise HTTPException(403, "Noto'g'ri bot kaliti")

    phone = normalize_phone(data.phone)
    user = db.scalar(select(User).where(User.phone == phone))
    if user is None:
        # Bot orqali kelgan akkauntga tasodifiy parol: saytga faqat parolni
        # tiklash orqali kirish mumkin bo'ladi.
        user = User(
            phone=phone,
            name=data.name,
            password_hash=hash_password(secrets.token_urlsafe(24)),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return TokenOut(access_token=create_token(user.id), user=user)
