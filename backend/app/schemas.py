from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def _safe_url(value: str) -> str:
    """Rasm/havola faqat o'z saytimizdagi yo'l yoki http(s) bo'lishi mumkin."""
    value = value.strip()
    if not value:
        return value
    if value.startswith("//") or not value.startswith(("/", "#", "https://", "http://")):
        raise ValueError("Havola '/', '#', http:// yoki https:// bilan boshlanishi kerak")
    return value


# ---------- Auth ----------
class RegisterIn(BaseModel):
    phone: str = Field(min_length=9, max_length=20)
    name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=6, max_length=100)


class LoginIn(BaseModel):
    phone: str
    password: str


class BotAuthIn(BaseModel):
    phone: str = Field(min_length=9, max_length=20)
    name: str = Field(min_length=1, max_length=100)


class UserOut(ORM):
    id: int
    phone: str
    name: str
    is_admin: bool


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Ommaviy menyu ----------
class CategoryOut(ORM):
    id: int
    name: str
    slug: str


class ProductOut(ORM):
    id: int
    category_id: int
    name: str
    description: str
    price: int
    image_url: str
    is_active: bool


class BranchOut(ORM):
    id: int
    name: str
    address: str
    phone: str
    work_hours: str
    lat: float
    lng: float


class BannerOut(ORM):
    id: int
    title: str
    subtitle: str
    image_url: str
    link: str


# ---------- Buyurtmalar ----------
class CartItemIn(BaseModel):
    product_id: int
    qty: int = Field(ge=1, le=50)


class OrderIn(BaseModel):
    items: list[CartItemIn] = Field(min_length=1)
    address: str = Field(min_length=5, max_length=255)
    phone: str = Field(min_length=9, max_length=20)
    payment_method: Literal["cash", "card"] = "cash"
    comment: str = Field(default="", max_length=255)


class OrderItemOut(ORM):
    product_id: int
    name: str
    price: int
    qty: int


class OrderOut(ORM):
    id: int
    status: str
    total: int
    address: str
    phone: str
    payment_method: str
    comment: str
    created_at: datetime
    items: list[OrderItemOut]


class AdminOrderOut(OrderOut):
    user_name: str = ""


class StatusIn(BaseModel):
    status: Literal["new", "cooking", "delivering", "done", "cancelled"]


# ---------- Admin ----------
class ProductIn(BaseModel):
    category_id: int
    name: str = Field(min_length=2, max_length=120)  # o'zbekcha (asosiy)
    name_ru: str = Field(default="", max_length=120)
    name_en: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=1000)
    description_ru: str = Field(default="", max_length=1000)
    description_en: str = Field(default="", max_length=1000)
    price: int = Field(gt=0, le=100_000_000)
    image_url: str = Field(default="", max_length=300)
    sort: int = 0
    is_active: bool = True

    _check_image = field_validator("image_url")(_safe_url)


class ProductAdminOut(ORM):
    id: int
    category_id: int
    name: str
    name_ru: str
    name_en: str
    description: str
    description_ru: str
    description_en: str
    price: int
    image_url: str
    sort: int
    is_active: bool


class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    name_ru: str = Field(default="", max_length=80)
    name_en: str = Field(default="", max_length=80)
    slug: str = Field(min_length=2, max_length=80, pattern=r"^[a-z0-9-]+$")
    sort: int = 0


class CategoryAdminOut(ORM):
    id: int
    name: str
    name_ru: str
    name_en: str
    slug: str
    sort: int
    products_count: int = 0


class BannerIn(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    title_ru: str = Field(default="", max_length=120)
    title_en: str = Field(default="", max_length=120)
    subtitle: str = Field(default="", max_length=255)
    subtitle_ru: str = Field(default="", max_length=255)
    subtitle_en: str = Field(default="", max_length=255)
    image_url: str = Field(default="", max_length=300)
    link: str = Field(default="", max_length=300)
    sort: int = 0
    is_active: bool = True

    _check_image = field_validator("image_url")(_safe_url)
    _check_link = field_validator("link")(_safe_url)


class BannerAdminOut(ORM):
    id: int
    title: str
    title_ru: str
    title_en: str
    subtitle: str
    subtitle_ru: str
    subtitle_en: str
    image_url: str
    link: str
    sort: int
    is_active: bool


class BranchIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    name_ru: str = Field(default="", max_length=120)
    name_en: str = Field(default="", max_length=120)
    address: str = Field(min_length=3, max_length=255)
    address_ru: str = Field(default="", max_length=255)
    address_en: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=30)
    work_hours: str = Field(default="10:00 - 23:00", max_length=50)
    lat: float = Field(default=0, ge=-90, le=90)
    lng: float = Field(default=0, ge=-180, le=180)


class BranchAdminOut(ORM):
    id: int
    name: str
    name_ru: str
    name_en: str
    address: str
    address_ru: str
    address_en: str
    phone: str
    work_hours: str
    lat: float
    lng: float


class CustomerOut(BaseModel):
    id: int
    name: str
    phone: str
    created_at: datetime
    orders_count: int
    total_spent: int
