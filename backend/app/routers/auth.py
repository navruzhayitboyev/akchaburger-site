from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..i18n import get_lang, msg
from ..models import User
from ..schemas import LoginIn, RegisterIn, TokenOut, UserOut
from ..security import create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def normalize_phone(phone: str) -> str:
    return "".join(ch for ch in phone if ch.isdigit() or ch == "+")


@router.post("/register", response_model=TokenOut, status_code=201)
def register(
    data: RegisterIn, db: Session = Depends(get_db), lang: str = Depends(get_lang)
):
    phone = normalize_phone(data.phone)
    if db.scalar(select(User).where(User.phone == phone)):
        raise HTTPException(400, msg("phone_taken", lang))
    user = User(phone=phone, name=data.name, password_hash=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=create_token(user.id), user=user)


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    user = db.scalar(select(User).where(User.phone == normalize_phone(data.phone)))
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, msg("bad_credentials", lang))
    return TokenOut(access_token=create_token(user.id), user=user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user
