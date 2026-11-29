"""3 tilli qo'llab-quvvatlash: uz (asosiy), ru, en.

Til Accept-Language sarlavhasidan olinadi (frontend va bot uni aniq yuboradi).
"""
from fastapi import Header

LANGS = ("uz", "ru", "en")
DEFAULT = "uz"


def get_lang(accept_language: str | None = Header(default=None)) -> str:
    if accept_language:
        for part in accept_language.split(","):
            code = part.split(";")[0].strip().lower()[:2]
            if code in LANGS:
                return code
    return DEFAULT


def loc(obj, field: str, lang: str) -> str:
    """obj.field_ru / obj.field_en bo'lsa shuni, bo'lmasa o'zbekchasini qaytaradi."""
    if lang != DEFAULT:
        value = getattr(obj, f"{field}_{lang}", "")
        if value:
            return value
    return getattr(obj, field)


MESSAGES = {
    "login_required": {
        "uz": "Kirish talab qilinadi",
        "ru": "Требуется вход в систему",
        "en": "Login required",
    },
    "bad_token": {
        "uz": "Token yaroqsiz",
        "ru": "Недействительный токен",
        "en": "Invalid token",
    },
    "user_not_found": {
        "uz": "Foydalanuvchi topilmadi",
        "ru": "Пользователь не найден",
        "en": "User not found",
    },
    "admin_only": {
        "uz": "Faqat admin uchun",
        "ru": "Только для администратора",
        "en": "Admins only",
    },
    "phone_taken": {
        "uz": "Bu telefon raqam ro'yxatdan o'tgan",
        "ru": "Этот номер телефона уже зарегистрирован",
        "en": "This phone number is already registered",
    },
    "bad_credentials": {
        "uz": "Telefon yoki parol noto'g'ri",
        "ru": "Неверный телефон или пароль",
        "en": "Incorrect phone or password",
    },
    "category_not_found": {
        "uz": "Kategoriya topilmadi",
        "ru": "Категория не найдена",
        "en": "Category not found",
    },
    "product_not_found": {
        "uz": "Mahsulot topilmadi",
        "ru": "Товар не найден",
        "en": "Product not found",
    },
    "items_unavailable": {
        "uz": "Savatdagi ba'zi mahsulotlar mavjud emas",
        "ru": "Некоторых товаров из корзины больше нет в наличии",
        "en": "Some items in your cart are no longer available",
    },
    "min_order": {
        "uz": "Minimal buyurtma summasi {amount}",
        "ru": "Минимальная сумма заказа {amount}",
        "en": "Minimum order amount is {amount}",
    },
    "order_not_found": {
        "uz": "Buyurtma topilmadi",
        "ru": "Заказ не найден",
        "en": "Order not found",
    },
}


def msg(key: str, lang: str, **kwargs) -> str:
    text = MESSAGES[key].get(lang) or MESSAGES[key][DEFAULT]
    return text.format(**kwargs)
