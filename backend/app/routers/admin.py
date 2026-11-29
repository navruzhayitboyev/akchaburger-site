"""Admin panel API. Router darajasida admin_user talab qilinadi — hamma endpoint himoyalangan."""
import secrets
from datetime import datetime, time, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import app_settings
from ..database import get_db
from ..models import (
    Banner, Branch, Category, Order, OrderItem, Product, Setting, User,
)
from ..schemas import (
    AdminOrderOut, BannerAdminOut, BannerIn, BranchAdminOut, BranchIn,
    CategoryAdminOut, CategoryIn, CustomerOut, OrderOut, ProductAdminOut,
    ProductIn, StatusIn,
)
from ..security import admin_user

router = APIRouter(
    prefix="/api/admin", tags=["admin"], dependencies=[Depends(admin_user)]
)

TZ = timezone(timedelta(hours=5))  # Toshkent (UTC+5)
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
MAX_UPLOAD = 5 * 1024 * 1024  # 5 MB
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def admin_order(o: Order) -> AdminOrderOut:
    out = AdminOrderOut(**OrderOut.model_validate(o).model_dump())
    out.user_name = o.user.name if o.user else ""
    return out


def _get_or_404(db: Session, model, obj_id: int, what: str):
    obj = db.get(model, obj_id)
    if obj is None:
        raise HTTPException(404, f"{what} topilmadi")
    return obj


# =====================================================================
# Dashboard
# =====================================================================
@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    today = datetime.now(TZ).date()
    days = [today - timedelta(days=i) for i in range(6, -1, -1)]
    start_utc = (
        datetime.combine(days[0], time.min, tzinfo=TZ)
        .astimezone(timezone.utc)
        .replace(tzinfo=None)
    )

    per_day = {d: {"date": d.isoformat(), "orders": 0, "revenue": 0} for d in days}
    week_orders = db.scalars(
        select(Order).where(Order.created_at >= start_utc, Order.status != "cancelled")
    ).all()
    for o in week_orders:
        d = o.created_at.replace(tzinfo=timezone.utc).astimezone(TZ).date()
        if d in per_day:
            per_day[d]["orders"] += 1
            per_day[d]["revenue"] += o.total

    total_orders, total_revenue = db.execute(
        select(func.count(Order.id), func.coalesce(func.sum(Order.total), 0)).where(
            Order.status != "cancelled"
        )
    ).one()

    by_status = {
        status: count
        for status, count in db.execute(
            select(Order.status, func.count()).group_by(Order.status)
        )
    }

    top = db.execute(
        select(
            OrderItem.name,
            func.sum(OrderItem.qty),
            func.sum(OrderItem.qty * OrderItem.price),
        )
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.status != "cancelled")
        .group_by(OrderItem.name)
        .order_by(func.sum(OrderItem.qty).desc())
        .limit(5)
    ).all()

    customers = db.scalar(
        select(func.count(User.id)).where(User.is_admin.is_(False))
    )
    new_customers = db.scalar(
        select(func.count(User.id)).where(
            User.is_admin.is_(False), User.created_at >= start_utc
        )
    )

    recent = db.scalars(
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.user))
        .order_by(Order.id.desc())
        .limit(6)
    ).all()

    return {
        "today": per_day[today],
        "total_orders": total_orders,
        "total_revenue": int(total_revenue),
        "avg_check": int(total_revenue // total_orders) if total_orders else 0,
        "customers": customers,
        "new_customers_7d": new_customers,
        "by_status": by_status,
        "last_7_days": list(per_day.values()),
        "top_products": [
            {"name": n, "qty": int(q), "revenue": int(r)} for n, q, r in top
        ],
        "recent_orders": [admin_order(o).model_dump(mode="json") for o in recent],
    }


# =====================================================================
# Buyurtmalar
# =====================================================================
@router.get("/orders", response_model=list[AdminOrderOut])
def orders(
    status: str | None = None,
    q: str | None = None,
    limit: int = Query(200, ge=1, le=500),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.user))
        .order_by(Order.id.desc())
        .limit(limit)
    )
    if status:
        stmt = stmt.where(Order.status == status)
    if q:
        q = q.strip()
        like = f"%{q}%"
        conds = [Order.phone.like(like), Order.address.like(like)]
        if q.isdigit():
            conds.append(Order.id == int(q))
        stmt = stmt.where(or_(*conds))
    return [admin_order(o) for o in db.scalars(stmt).all()]


@router.patch("/orders/{order_id}", response_model=AdminOrderOut)
def set_order_status(order_id: int, data: StatusIn, db: Session = Depends(get_db)):
    order = _get_or_404(db, Order, order_id, "Buyurtma")
    order.status = data.status
    db.commit()
    db.refresh(order)
    return admin_order(order)


# =====================================================================
# Taomlar
# =====================================================================
@router.get("/products", response_model=list[ProductAdminOut])
def list_products(db: Session = Depends(get_db)):
    q = select(Product).order_by(Product.category_id, Product.sort, Product.id)
    return db.scalars(q).all()


@router.post("/products", response_model=ProductAdminOut, status_code=201)
def create_product(data: ProductIn, db: Session = Depends(get_db)):
    _get_or_404(db, Category, data.category_id, "Kategoriya")
    product = Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.put("/products/{product_id}", response_model=ProductAdminOut)
def update_product(product_id: int, data: ProductIn, db: Session = Depends(get_db)):
    product = _get_or_404(db, Product, product_id, "Taom")
    _get_or_404(db, Category, data.category_id, "Kategoriya")
    for key, value in data.model_dump().items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    """Buyurtmalarda ishlatilgan taom o'chirilmaydi, faqat menyudan yashiriladi."""
    product = _get_or_404(db, Product, product_id, "Taom")
    used = db.scalar(
        select(func.count(OrderItem.id)).where(OrderItem.product_id == product_id)
    )
    if used:
        product.is_active = False
        db.commit()
        return {"deleted": False, "hidden": True}
    db.delete(product)
    db.commit()
    return {"deleted": True, "hidden": False}


# =====================================================================
# Kategoriyalar
# =====================================================================
@router.get("/categories", response_model=list[CategoryAdminOut])
def list_categories(db: Session = Depends(get_db)):
    counts = dict(
        db.execute(select(Product.category_id, func.count()).group_by(Product.category_id)).all()
    )
    rows = db.scalars(select(Category).order_by(Category.sort, Category.id)).all()
    return [
        CategoryAdminOut(
            id=c.id, name=c.name, name_ru=c.name_ru, name_en=c.name_en,
            slug=c.slug, sort=c.sort, products_count=counts.get(c.id, 0),
        )
        for c in rows
    ]


def _check_slug(db: Session, slug: str, own_id: int | None = None):
    other = db.scalar(select(Category).where(Category.slug == slug))
    if other and other.id != own_id:
        raise HTTPException(400, "Bu slug band, boshqasini tanlang")


@router.post("/categories", response_model=CategoryAdminOut, status_code=201)
def create_category(data: CategoryIn, db: Session = Depends(get_db)):
    _check_slug(db, data.slug)
    cat = Category(**data.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryAdminOut(**{**data.model_dump(), "id": cat.id, "products_count": 0})


@router.put("/categories/{cat_id}", response_model=CategoryAdminOut)
def update_category(cat_id: int, data: CategoryIn, db: Session = Depends(get_db)):
    cat = _get_or_404(db, Category, cat_id, "Kategoriya")
    _check_slug(db, data.slug, cat.id)
    for key, value in data.model_dump().items():
        setattr(cat, key, value)
    db.commit()
    count = db.scalar(select(func.count(Product.id)).where(Product.category_id == cat.id))
    return CategoryAdminOut(**{**data.model_dump(), "id": cat.id, "products_count": count})


@router.delete("/categories/{cat_id}", status_code=204)
def delete_category(cat_id: int, db: Session = Depends(get_db)):
    cat = _get_or_404(db, Category, cat_id, "Kategoriya")
    if db.scalar(select(func.count(Product.id)).where(Product.category_id == cat.id)):
        raise HTTPException(400, "Kategoriyada taomlar bor. Avval ularni boshqa kategoriyaga o'tkazing yoki o'chiring")
    db.delete(cat)
    db.commit()


# =====================================================================
# Bannerlar
# =====================================================================
@router.get("/banners", response_model=list[BannerAdminOut])
def list_banners(db: Session = Depends(get_db)):
    return db.scalars(select(Banner).order_by(Banner.sort, Banner.id)).all()


@router.post("/banners", response_model=BannerAdminOut, status_code=201)
def create_banner(data: BannerIn, db: Session = Depends(get_db)):
    banner = Banner(**data.model_dump())
    db.add(banner)
    db.commit()
    db.refresh(banner)
    return banner


@router.put("/banners/{banner_id}", response_model=BannerAdminOut)
def update_banner(banner_id: int, data: BannerIn, db: Session = Depends(get_db)):
    banner = _get_or_404(db, Banner, banner_id, "Banner")
    for key, value in data.model_dump().items():
        setattr(banner, key, value)
    db.commit()
    db.refresh(banner)
    return banner


@router.delete("/banners/{banner_id}", status_code=204)
def delete_banner(banner_id: int, db: Session = Depends(get_db)):
    db.delete(_get_or_404(db, Banner, banner_id, "Banner"))
    db.commit()


# =====================================================================
# Filiallar
# =====================================================================
@router.get("/branches", response_model=list[BranchAdminOut])
def list_branches(db: Session = Depends(get_db)):
    return db.scalars(select(Branch).order_by(Branch.id)).all()


@router.post("/branches", response_model=BranchAdminOut, status_code=201)
def create_branch(data: BranchIn, db: Session = Depends(get_db)):
    branch = Branch(**data.model_dump())
    db.add(branch)
    db.commit()
    db.refresh(branch)
    return branch


@router.put("/branches/{branch_id}", response_model=BranchAdminOut)
def update_branch(branch_id: int, data: BranchIn, db: Session = Depends(get_db)):
    branch = _get_or_404(db, Branch, branch_id, "Filial")
    for key, value in data.model_dump().items():
        setattr(branch, key, value)
    db.commit()
    db.refresh(branch)
    return branch


@router.delete("/branches/{branch_id}", status_code=204)
def delete_branch(branch_id: int, db: Session = Depends(get_db)):
    db.delete(_get_or_404(db, Branch, branch_id, "Filial"))
    db.commit()


# =====================================================================
# Mijozlar
# =====================================================================
@router.get("/customers", response_model=list[CustomerOut])
def customers(db: Session = Depends(get_db)):
    rows = db.execute(
        select(
            User,
            func.count(Order.id),
            func.coalesce(func.sum(Order.total), 0),
        )
        .outerjoin(Order, (Order.user_id == User.id) & (Order.status != "cancelled"))
        .where(User.is_admin.is_(False))
        .group_by(User.id)
        .order_by(User.id.desc())
    ).all()
    return [
        CustomerOut(
            id=u.id, name=u.name, phone=u.phone, created_at=u.created_at,
            orders_count=cnt, total_spent=int(total),
        )
        for u, cnt, total in rows
    ]


# =====================================================================
# Sozlamalar
# =====================================================================
@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    return app_settings.get_all(db)


@router.put("/settings")
def put_settings(data: dict[str, str], db: Session = Depends(get_db)):
    for key, value in data.items():
        if key not in app_settings.DEFAULTS:
            raise HTTPException(400, f"Noma'lum sozlama: {key}")
        value = str(value).strip()[:500]
        if key in app_settings.NUMERIC:
            if not value.isdigit() or int(value) > 10_000_000:
                raise HTTPException(400, "Summa musbat butun son bo'lishi kerak")
        row = db.get(Setting, key)
        if row:
            row.value = value
        else:
            db.add(Setting(key=key, value=value))
    db.commit()
    return app_settings.get_all(db)


# =====================================================================
# Rasm yuklash
# =====================================================================
def _looks_like_image(head: bytes) -> bool:
    return (
        head.startswith(b"\xff\xd8\xff")                      # JPEG
        or head.startswith(b"\x89PNG\r\n\x1a\n")             # PNG
        or head.startswith((b"GIF87a", b"GIF89a"))           # GIF
        or (head[:4] == b"RIFF" and head[8:12] == b"WEBP")   # WEBP
    )


@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in IMAGE_EXT:
        raise HTTPException(400, "Faqat JPG, PNG, WEBP yoki GIF rasm yuklash mumkin")
    data = await file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "Rasm hajmi 5 MB dan oshmasligi kerak")
    if not _looks_like_image(data[:16]):
        raise HTTPException(400, "Fayl rasm emas")
    UPLOAD_DIR.mkdir(exist_ok=True)
    name = secrets.token_hex(12) + ext
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"/uploads/{name}"}
