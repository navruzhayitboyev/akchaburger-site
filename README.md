# Lavash — taom yetkazib berish tizimi

FastAPI + SQLite + vanilla JS. Uch qism: **sayt**, **admin panel**, **Telegram bot**. Uch til: uz / ru / en.

## 1. Ishga tushirish

Python 3.10+ kerak.

```bash
cd backend
python -m venv venv
venv\Scripts\activate           # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # Mac/Linux: cp .env.example .env   (so'ng .env ni to'ldiring)
python seed.py                  # menyu, filiallar, bannerlar, admin akkaunt
uvicorn app.main:app --reload --env-file .env
```

- Sayt: http://127.0.0.1:8000
- **Admin panel: http://127.0.0.1:8000/admin**
- API hujjatlari: http://127.0.0.1:8000/docs

Admin akkaunt (seed.py yaratadi): o‘rnatish vaqtida yaratiladi.
**Parolni o'zgartirish:** `python seed.py` ni birinchi marta ishga tushirishdan OLDIN
`seed.py` oxiridagi `admin123` ni o'z parolingizga almashtiring.

## 2. Admin panel (/admin)

Faqat `is_admin` akkauntlar kira oladi. Bo'limlar:

| Bo'lim | Nima qiladi |
|---|---|
| Dashboard | Bugungi buyurtma/tushum, o'rtacha chek, mijozlar, 7 kunlik grafik, holatlar, eng ko'p sotilgan taomlar |
| Buyurtmalar | Qidiruv, holat bo'yicha filtr, holatni o'zgartirish. Yangi buyurtma kelsa belgi chiqadi |
| Taomlar | Qo'shish/tahrirlash/o'chirish, 3 tilda nom va tavsif, **rasm yuklash** (JPG/PNG/WEBP, 5 MB gacha), yoqish/o'chirish |
| Kategoriyalar | 3 tilda nom, tartib |
| Bannerlar | Bosh sahifa slayderi |
| Filiallar | Manzil, telefon, ish vaqti, koordinatalar |
| Mijozlar | Ro'yxat, buyurtmalar soni va jami xarajat |
| Sozlamalar | Yetkazib berish narxi, minimal buyurtma summasi, telefon, ish vaqti, Telegram/Instagram |

Sozlamalar saytda ham, botda ham darhol ishlaydi.

## 3. Telegram bot

1. @BotFather da `/newbot` qiling va tokenni oling.
2. `bot/.env` ga yozing: `BOT_TOKEN`, `BOT_SECRET` (uzun tasodifiy qator), `ADMIN_CHAT_ID`.
3. `bot/.env` (`.env.example` dan nusxa): `BOT_TOKEN`, `BOT_SECRET` (backenddagi bilan **bir xil**), `API_URL`.
4. Backend ishlab turganda boshqa terminalda:
   ```bash
   cd bot
   python -m venv venv && venv\Scripts\activate
   pip install -r requirements.txt
   python bot.py
   ```

`ADMIN_CHAT_ID` ni topish: Telegramda @userinfobot ga `/start` yozing, "Id" raqamini oling.
O'zingiz botga ham `/start` bosing, aks holda bot sizga yozolmaydi. Bo'sh bo'lsa admin xabari yuborilmaydi.
Yangi buyurtma (sayt yoki bot orqali) kelganda adminga Telegram xabar boradi.

Bot: til tanlash, telefon (kontakt tugmasi), menyu, savat, manzil/lokatsiya, **naqd yoki karta (terminal orqali)**,
tasdiqlash, oxirgi buyurtmalar, filiallar.

## 4. Tillar

- **Sayt:** tepadagi til tanlagich, tanlov brauzerda saqlanadi.
- **Bot:** birinchi `/start` da til so'raladi, keyin «🌐 Til» tugmasi.
- **Backend:** til `Accept-Language` sarlavhasida keladi; taom, kategoriya, banner, filial nomlari va xatolar
  shu tilda qaytadi. Tarjima kiritilmagan bo'lsa o'zbekcha chiqadi.
- Admin panel o'zbek tilida. Adminga boradigan Telegram xabar ham o'zbek tilida.

## 5. Eslatmalar

- **Taom rasmlari:** `frontend/img/` da 9 ta original rasm bor, `python seed.py` ularni taomlarga ulaydi
  (eski bazada rasmsiz taomlarga ham qo'shadi, admin yuklagan rasmlarga tegmaydi).
  O'z rasmingizni qo'yish: admin panel → Taomlar → Tahrirlash → rasm yuklash.
  Rasm ostidagi nom saytda tanlangan tilda (uz/ru/en) chiqadi.

- Eski baza (`backend/lavash.db`) bo'lsa o'chirish shart emas: yangi ustunlar ishga tushganda avtomatik qo'shiladi.
  `python seed.py` mavjud menyuga tegmaydi, faqat yo'q bannerlarni qo'shadi.
- Yuklangan rasmlar `backend/uploads/` papkasida saqlanadi (zalohalang).
- Internetga chiqarishdan oldin: `SECRET_KEY` va `BOT_SECRET` ni o'zgartiring, admin parolini almashtiring,
  HTTPS ishlating.
- «Karta» onlayn to'lov emas: karta faqat kuryerdagi terminalda yechib olinadi. Click/Payme ulanmagan.
- Bot holati (til, savat) xotirada: bot qayta ishga tushsa `/start` ni qayta bosish kerak.
- Dizayn va tuzilma EVOS kabi taom yetkazib berish saytlari uslubida, lekin brend, logotip va
  rasmlar o'zingizniki ("Lavash").

## 6. Struktura

```
lavash-app/
├── backend/
│   ├── seed.py, requirements.txt, .env.example
│   └── app/
│       ├── main.py          # ilova, routerlar, statik fayllar, /admin
│       ├── database.py      # engine, sessiya, avtomatik migratsiya
│       ├── models.py        # User, Category, Product, Banner, Branch, Setting, Order, OrderItem
│       ├── schemas.py       # Pydantic validatsiya
│       ├── security.py      # parol hash, JWT, current_user, admin_user
│       ├── i18n.py          # 3 til
│       ├── app_settings.py  # sozlamalar (yetkazish narxi, minimal summa, ...)
│       ├── notify.py        # adminga Telegram xabar
│       └── routers/         # auth, menu (ommaviy), orders, admin (himoyalangan), bot
├── frontend/
│   ├── index.html, style.css, app.js     # mijoz sayti
│   └── admin.html, admin.css, admin.js   # admin panel
└── bot/
    └── bot.py, requirements.txt, .env.example
```
