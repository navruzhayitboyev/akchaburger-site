"""Sozlamalar: bazadagi qiymat bo'lmasa DEFAULTS ishlatiladi."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Setting

DEFAULTS: dict[str, str] = {
    "delivery_fee": "10000",
    "min_order": "30000",
    "phone": "+998 71 000 00 00",
    "work_hours": "10:00 - 23:00",
    "telegram": "",
    "instagram": "",
}
NUMERIC = {"delivery_fee", "min_order"}


def get_all(db: Session) -> dict[str, str]:
    data = dict(DEFAULTS)
    for row in db.scalars(select(Setting)):
        if row.key in DEFAULTS:
            data[row.key] = row.value
    return data


def get_int(db: Session, key: str) -> int:
    try:
        return int(get_all(db)[key])
    except (KeyError, ValueError):
        return int(DEFAULTS[key])
