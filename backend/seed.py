"""Boshlang'ich ma'lumotlar: python seed.py"""
from app.database import Base, SessionLocal, engine, migrate
from app.models import Banner, Branch, Category, Product, User
from app.security import hash_password

Base.metadata.create_all(bind=engine)
migrate()
db = SessionLocal()

BANNERS = [
    Banner(title="Issiq lavash — 20 daqiqada", title_ru="Горячий лаваш — за 20 минут",
           title_en="Hot lavash in 20 minutes",
           subtitle="Toshkent bo'ylab yetkazib berish", subtitle_ru="Доставка по всему Ташкенту",
           subtitle_en="Delivery across Tashkent", link="#/", sort=1),
    Banner(title="Oilaviy kombo — to'yib yeng", title_ru="Семейное комбо — на всех",
           title_en="Family combo — enough for everyone",
           subtitle="4 ta lavash, fri va ichimlik bir narxda",
           subtitle_ru="4 лаваша, фри и напиток по одной цене",
           subtitle_en="4 lavash, fries and a drink at one price", link="#/", sort=2),
]

# Eski bazada (menyu bor) ham bannerlar qo'shiladi, mavjud ma'lumotlarga tegilmaydi.
if not db.query(Banner).count():
    db.add_all(BANNERS)
    db.commit()
    print("Bannerlar qo'shildi.")

# Taom rasmlari (frontend/img/ papkasidagi original rasmlar), kalit — o'zbekcha nom.
IMG = {
    "Mol go'shtli lavash": "/static/img/lavash-beef.svg",
    "Tovuqli lavash": "/static/img/lavash-chicken.svg",
    "Pishloqli lavash": "/static/img/lavash-cheese.svg",
    "Klassik burger": "/static/img/burger-classic.svg",
    "Chizburger": "/static/img/burger-cheese.svg",
    "Lavash kombo": "/static/img/combo.svg",
    "Oilaviy kombo": "/static/img/combo-family.svg",
    "Cola 0.5L": "/static/img/cola.svg",
    "Choy (ko'k)": "/static/img/tea.svg",
}

# Eski bazadagi rasmsiz taomlarga rasm qo'shamiz (admin yuklagan rasmlarga tegilmaydi).
_added = 0
for _p in db.query(Product).filter(Product.image_url == ""):
    if _p.name in IMG:
        _p.image_url = IMG[_p.name]
        _added += 1
if _added:
    db.commit()
    print(f"{_added} ta taomga rasm qo'shildi.")

if db.query(Category).count():
    print("Menyu allaqachon bor, o'zgartirilmadi.")
    raise SystemExit

# slug: (uz, ru, en, sort)
CATS = {
    "lavash": ("Lavash", "Лаваш", "Lavash", 1),
    "burger": ("Burger", "Бургеры", "Burgers", 2),
    "combo": ("Kombo", "Комбо", "Combos", 3),
    "drinks": ("Ichimliklar", "Напитки", "Drinks", 4),
}
cats = {}
for slug, (uz, ru, en, sort) in CATS.items():
    cats[slug] = Category(name=uz, name_ru=ru, name_en=en, slug=slug, sort=sort)
db.add_all(cats.values())
db.flush()

# (kategoriya, emoji, narx, (uz nom, ru nom, en nom), (uz tavsif, ru tavsif, en tavsif))
MENU = [
    ("lavash", "🌯", 32000,
     ("Mol go'shtli lavash", "Лаваш с говядиной", "Beef lavash"),
     ("Yangi sabzavot va maxsus sous bilan",
      "Со свежими овощами и фирменным соусом",
      "With fresh vegetables and our signature sauce")),
    ("lavash", "🌯", 28000,
     ("Tovuqli lavash", "Лаваш с курицей", "Chicken lavash"),
     ("Grill tovuq, pomidor, bodring",
      "Курица гриль, помидоры, огурцы",
      "Grilled chicken, tomato, cucumber")),
    ("lavash", "🧀", 35000,
     ("Pishloqli lavash", "Лаваш с сыром", "Cheese lavash"),
     ("Ikki xil pishloq bilan", "С двумя видами сыра", "With two kinds of cheese")),
    ("burger", "🍔", 30000,
     ("Klassik burger", "Классический бургер", "Classic burger"),
     ("Mol go'shti kotleti, salat, pishloq",
      "Говяжья котлета, салат, сыр",
      "Beef patty, lettuce, cheese")),
    ("burger", "🍔", 34000,
     ("Chizburger", "Чизбургер", "Cheeseburger"),
     ("Qo'sh pishloq, bodring tuzlama",
      "Двойной сыр, маринованные огурцы",
      "Double cheese, pickles")),
    ("combo", "🍟", 52000,
     ("Lavash kombo", "Лаваш комбо", "Lavash combo"),
     ("Lavash + fri + ichimlik",
      "Лаваш + картофель фри + напиток",
      "Lavash + fries + drink")),
    ("combo", "🍱", 175000,
     ("Oilaviy kombo", "Семейное комбо", "Family combo"),
     ("4 ta lavash, katta fri, 1.5L ichimlik",
      "4 лаваша, большая порция фри, напиток 1.5 л",
      "4 lavash, large fries, 1.5L drink")),
    ("drinks", "🥤", 9000,
     ("Cola 0.5L", "Кола 0.5 л", "Cola 0.5L"), ("", "", "")),
    ("drinks", "🍵", 5000,
     ("Choy (ko'k)", "Чай (зелёный)", "Tea (green)"),
     ("Issiq choy", "Горячий чай", "Hot tea")),
]
for i, (slug, emoji, price, (n_uz, n_ru, n_en), (d_uz, d_ru, d_en)) in enumerate(MENU):
    db.add(
        Product(
            category_id=cats[slug].id, price=price, sort=i, image_url=IMG.get(n_uz, ""),
            name=n_uz, name_ru=n_ru, name_en=n_en,
            description=d_uz, description_ru=d_ru, description_en=d_en,
        )
    )

db.add_all(
    [
        Branch(
            name="Zarbdor markaziy filiali",
            name_ru="Центральный филиал Зарbdор",
            name_en="Zarbdor central branch",
            address="Jizzax viloyati, Zarbdor tumani, markaz",
            address_ru="Джизакская область, Зафардорский район, центр",
            address_en="Jizzakh region, Zarbdor district, center",
            phone="+998 98 888 21 31",
            lat=40.088716, lng=68.151709
        ),
        Branch(
            name="Bo‘ston filiali",
            name_ru="Филиал Бустон",
            name_en="Boston branch",
            address="Jizzax viloyati, Zarbdor tumani, Bo‘ston shaharchasi",
            address_ru="Джизакская область, Зарbdорский район, поселок Бустон",
            address_en="Jizzakh region, Zarbdor district, Boston town",
            phone="+998 98 888 21 31",
            lat=40.0910, lng=68.1550
        ),
        Branch(
            name="Sharq Yulduzi filiali",
            name_ru="Филиал Шарк Юлдузи",
            name_en="Sharq Yulduzi branch",
            address="Jizzax viloyati, Zarbdor tumani, Sharq Yulduzi MFY",
            address_ru="Джизакская область, Зарbdорский район, махалля Шарк Юлдузи",
            address_en="Jizzakh region, Zarbdor district, Sharq Yulduzi neighborhood",
            phone="+998 98 888 21 31",
            lat=40.0850, lng=68.1480
        ),
    ]
)
