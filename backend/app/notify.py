"""Adminga Telegram orqali yangi buyurtma haqida xabar yuborish.

BOT_TOKEN va ADMIN_CHAT_ID berilmasa — hech narsa qilmaydi (xatosiz o'tadi).
"""
import html
import logging
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

log = logging.getLogger(__name__)
import html
import logging
import os

import httpx

log = logging.getLogger(__name__)

PAYMENT = {"cash": "Naqd", "card": "Karta (terminal orqali)"}


def _money(n: int) -> str:
    return f"{n:,}".replace(",", " ") + " so'm"


def format_order(order) -> str:
    """Buyurtmadan matn yasaydi. So'rov ichida chaqiriladi (sessiya ochiq paytda)."""
    e = html.escape
    items = "\n".join(f"• {e(i.name)} × {i.qty}" for i in order.items)
    lines = [
        f"🆕 <b>Yangi buyurtma #{order.id}</b>",
        f"👤 {e(order.user.name)}",
        f"📞 {e(order.phone)}",
        f"📍 {e(order.address)}",
        "",
        items,
        "",
        f"💳 To'lov: {PAYMENT.get(order.payment_method, order.payment_method)}",
        f"💰 <b>Jami: {_money(order.total)}</b>",
    ]
    if order.comment:
        lines.append(f"💬 {e(order.comment)}")
    return "\n".join(lines)


def send_admin(text: str) -> None:
    token = os.getenv("BOT_TOKEN", "")
    chat_id = os.getenv("ADMIN_CHAT_ID", "").strip()
    if not token or not chat_id:
        return
    try:
        r = httpx.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": text, "parse_mode": "HTML"},
            timeout=10,
        )
        if r.status_code != 200:
            log.warning("Admin xabari yuborilmadi: HTTP %s %s", r.status_code, r.text[:200])
    except httpx.HTTPError as exc:
        # URL da token bor — xabarning o'zini emas, faqat turini yozamiz
        log.warning("Admin xabari yuborilmadi: %s", type(exc).__name__)
