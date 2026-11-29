from getpass import getpass

from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from app.security import hash_password


def normalize_phone(phone):
    return "".join(
        ch for ch in phone
        if ch.isdigit() or ch == "+"
    )


phone = normalize_phone(input("Admin telefon raqami: "))
password = getpass("Yangi parol: ")
name = input("Admin ismi: ").strip()

if len(password) < 6:
    raise ValueError("Parol kamida 6 ta belgidan iborat bo'lishi kerak!")

db = SessionLocal()

try:
    user = db.scalar(
        select(User).where(User.phone == phone)
    )

    if user:
        user.password_hash = hash_password(password)
        user.is_admin = True
        user.name = name
        print("Mavjud admin ma'lumotlari yangilanmoqda...")
    else:
        user = User(
            phone=phone,
            name=name,
            password_hash=hash_password(password),
            is_admin=True
        )
        db.add(user)
        print("Yangi admin yaratilmoqda...")

    db.commit()
    print("Admin muvaffaqiyatli saqlandi!")

except Exception:
    db.rollback()
    raise

finally:
    db.close()