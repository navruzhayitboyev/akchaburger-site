"""Ommaviy (login talab qilmaydigan) endpointlar: menyu, filiallar, bannerlar, sozlamalar."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import app_settings
from ..database import get_db
from ..i18n import get_lang, loc
from ..models import Banner, Branch, Category, Product
from ..schemas import BannerOut, BranchOut, CategoryOut, ProductOut

router = APIRouter(prefix="/api", tags=["menu"])


def product_out(p: Product, lang: str) -> ProductOut:
    return ProductOut(
        id=p.id,
        category_id=p.category_id,
        name=loc(p, "name", lang),
        description=loc(p, "description", lang),
        price=p.price,
        image_url=p.image_url,
        is_active=p.is_active,
    )


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    rows = db.scalars(select(Category).order_by(Category.sort, Category.id)).all()
    return [CategoryOut(id=c.id, name=loc(c, "name", lang), slug=c.slug) for c in rows]


@router.get("/products", response_model=list[ProductOut])
def products(
    category: str | None = None,
    db: Session = Depends(get_db),
    lang: str = Depends(get_lang),
):
    q = select(Product).where(Product.is_active.is_(True))
    if category:
        q = q.join(Category).where(Category.slug == category)
    q = q.order_by(Product.sort, Product.id)
    return [product_out(p, lang) for p in db.scalars(q).all()]


@router.get("/branches", response_model=list[BranchOut])
def branches(db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    return [
        BranchOut(
            id=b.id,
            name=loc(b, "name", lang),
            address=loc(b, "address", lang),
            phone=b.phone,
            work_hours=b.work_hours,
            lat=b.lat,
            lng=b.lng,
        )
        for b in db.scalars(select(Branch).order_by(Branch.id)).all()
    ]


@router.get("/banners", response_model=list[BannerOut])
def banners(db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    rows = db.scalars(
        select(Banner).where(Banner.is_active.is_(True)).order_by(Banner.sort, Banner.id)
    ).all()
    return [
        BannerOut(
            id=b.id,
            title=loc(b, "title", lang),
            subtitle=loc(b, "subtitle", lang),
            image_url=b.image_url,
            link=b.link,
        )
        for b in rows
    ]


@router.get("/settings")
def public_settings(db: Session = Depends(get_db)):
    """Yetkazib berish narxi, minimal summa, telefon, ijtimoiy tarmoqlar."""
    data = app_settings.get_all(db)
    data["delivery_fee"] = int(data["delivery_fee"])
    data["min_order"] = int(data["min_order"])
    return data
