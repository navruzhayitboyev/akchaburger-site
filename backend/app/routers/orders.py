from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import app_settings
from ..database import get_db
from ..i18n import get_lang, loc, msg
from ..models import Order, OrderItem, Product, User
from ..notify import format_order, send_admin
from ..schemas import OrderIn, OrderOut
from ..security import current_user

router = APIRouter(prefix="/api", tags=["orders"])


def order_out(order: Order, lang: str) -> OrderOut:
    """Buyurtmani foydalanuvchi tilidagi taom nomlari bilan qaytaradi."""
    out = OrderOut.model_validate(order)
    for dto, item in zip(out.items, order.items):
        if item.product is not None:
            dto.name = loc(item.product, "name", lang)
    return out


@router.post("/orders", response_model=OrderOut, status_code=201)
def create_order(
    data: OrderIn,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
    lang: str = Depends(get_lang),
):
    # Narxni HECH QACHON klientdan olmaymiz — bazadan hisoblaymiz.
    ids = {item.product_id for item in data.items}
    found = {
        p.id: p
        for p in db.scalars(
            select(Product).where(Product.id.in_(ids), Product.is_active.is_(True))
        )
    }
    if len(found) != len(ids):
        raise HTTPException(400, msg("items_unavailable", lang))

    min_order = app_settings.get_int(db, "min_order")
    delivery_fee = app_settings.get_int(db, "delivery_fee")

    order = Order(
        user_id=user.id,
        address=data.address,
        phone=data.phone,
        payment_method=data.payment_method,
        comment=data.comment,
        total=0,
    )
    subtotal = 0
    for item in data.items:
        product = found[item.product_id]
        subtotal += product.price * item.qty
        order.items.append(
            OrderItem(
                product_id=product.id,
                name=product.name,  # snapshot (o'zbekcha); admin xabari uchun
                price=product.price,
                qty=item.qty,
            )
        )
    if subtotal < min_order:
        amount = f"{min_order:,}".replace(",", " ")
        raise HTTPException(400, msg("min_order", lang, amount=amount))

    order.total = subtotal + delivery_fee
    db.add(order)
    db.commit()
    db.refresh(order)
    # Matnni hozir yasaymiz (sessiya ochiq), yuborish esa javobdan keyin fonda
    background.add_task(send_admin, format_order(order))
    return order_out(order, lang)


@router.get("/orders/my", response_model=list[OrderOut])
def my_orders(
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
    lang: str = Depends(get_lang),
):
    q = (
        select(Order)
        .where(Order.user_id == user.id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .order_by(Order.id.desc())
    )
    return [order_out(o, lang) for o in db.scalars(q).all()]
