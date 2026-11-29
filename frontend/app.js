
/* Lavash — mijoz sayti (vanilla JS, hash-router, 3 til: uz / ru / en) */
"use strict";

const API = "/api";
const LANGS = ["uz", "ru", "en"];
const DATE_LOCALE = { uz: "uz-UZ", ru: "ru-RU", en: "en-GB" };
const STEPS = ["new", "cooking", "delivering", "done"];
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------
// Tarjimalar
// ---------------------------------------------------------------------------
const I18N = {
  uz: {
    title: "Lavash — issiq taomlar yetkazib berish",
    nav_menu: "Menyu", nav_branches: "Filiallar", nav_orders: "Buyurtmalarim",
    nav_admin: "Admin panel", nav_cart: "Savat", nav_login: "Kirish", nav_logout: "Chiqish",
    currency: "so'm",
    hero1_t: "Issiq lavash — 10 daqiqada", hero1_s: "Zarbdor bo'ylab yetkazib beramiz",
    hero2_t: "Oilaviy kombo — hammaga yetadi", hero2_s: "4 ta lavash, fri va ichimlik bir narxda",
    hero_cta: "Buyurtma berish",
    empty_menu: "Menyu hozircha bo'sh.",
    add: "Savatga qo'shish", close: "Yopish",
    cart_title: "Savat", cart_empty: "Savat bo'sh",
    cart_empty_hint: "Menyudan taom tanlang, u shu yerda ko'rinadi.", to_menu: "Menyuga o'tish",
    subtotal: "Taomlar", delivery: "Yetkazib berish", total: "Jami",
    checkout: "Buyurtmani rasmiylashtirish",
    min_left: (a) => `Minimal buyurtmagacha ${a} qoldi`, min_ok: "Minimal summaga yetdingiz",
    order_details: "Yetkazib berish ma'lumotlari", address: "Manzil",
    address_ph: "Ko'cha, uy, xonadon, mo'ljal", phone: "Telefon",
    payment: "To'lov turi", cash: "Naqd pul", cash_hint: "Kuryerga to'laysiz",
    card: "Karta (terminal orqali)", card_hint: "Karta faqat kuryerdagi terminalda yechib olinadi. Onlayn to'lov emas",
    comment: "Izoh", comment_ph: "Masalan: sousni alohida bering",
    place_order: "Buyurtma berish", your_order: "Sizning buyurtmangiz",
    login_needed: "Buyurtma berish uchun tizimga kiring.", login_link: "Kirish yoki ro'yxatdan o'tish",
    order_ok: "Buyurtma qabul qilindi",
    login_title: "Kirish", register_title: "Ro'yxatdan o'tish", name: "Ismingiz", password: "Parol",
    no_account: "Akkaunt yo'qmi? Ro'yxatdan o'ting", have_account: "Akkaunt bormi? Kiring",
    auth_side_t: "Tez buyurtma, issiq taom",
    auth_side_s: "Akkaunt bilan buyurtmalaringiz tarixi va holati doim ko'z oldingizda.",
    welcome: (n) => `Xush kelibsiz, ${n}`, logged_out: "Tizimdan chiqdingiz",
    branches_title: "Filiallar", on_map: "Xaritada ko'rish",
    orders_title: "Buyurtmalarim", order_n: (id) => `Buyurtma №${id}`,
    no_orders: "Hali buyurtmalar yo'q", no_orders_text: "Birinchi buyurtmangiz shu yerda ko'rinadi.",
    st_new: "Qabul qilindi", st_cooking: "Tayyorlanmoqda", st_delivering: "Yo'lda",
    st_done: "Yetkazildi", st_cancelled: "Bekor qilindi",
    footer_nav: "Sahifalar", footer_contact: "Aloqa", footer_hours: "Ish vaqti",
    footer_follow: "Ijtimoiy tarmoqlar",
    footer_tag: "Zarbdor bo'ylab issiq taomlar yetkazib berish.",
    footer_rights: "Barcha huquqlar himoyalangan.",
    error: "Xatolik", error_generic: "Xatolik yuz berdi. Qaytadan urinib ko'ring.",
  },
  ru: {
    title: "Lavash — доставка горячей еды",
    nav_menu: "Меню", nav_branches: "Филиалы", nav_orders: "Мои заказы",
    nav_admin: "Админ-панель", nav_cart: "Корзина", nav_login: "Войти", nav_logout: "Выйти",
    currency: "сум",
    hero1_t: "Горячий лаваш — за 20 минут", hero1_s: "Доставляем по всему Ташкенту",
    hero2_t: "Семейное комбо — хватит на всех", hero2_s: "4 лаваша, фри и напиток по одной цене",
    hero_cta: "Заказать",
    empty_menu: "Меню пока пусто.",
    add: "Добавить в корзину", close: "Закрыть",
    cart_title: "Корзина", cart_empty: "Корзина пуста",
    cart_empty_hint: "Выберите блюда в меню, и они появятся здесь.", to_menu: "Перейти в меню",
    subtotal: "Блюда", delivery: "Доставка", total: "Итого",
    checkout: "Оформить заказ",
    min_left: (a) => `До минимального заказа осталось ${a}`, min_ok: "Минимальная сумма набрана",
    order_details: "Данные для доставки", address: "Адрес",
    address_ph: "Улица, дом, квартира, ориентир", phone: "Телефон",
    payment: "Способ оплаты", cash: "Наличные", cash_hint: "Оплата курьеру",
    card: "Карта (через терминал)", card_hint: "Оплата картой только через терминал курьера. Это не онлайн-оплата",
    comment: "Комментарий", comment_ph: "Например: соус отдельно",
    place_order: "Оформить заказ", your_order: "Ваш заказ",
    login_needed: "Чтобы оформить заказ, войдите в аккаунт.", login_link: "Войти или зарегистрироваться",
    order_ok: "Заказ принят",
    login_title: "Вход", register_title: "Регистрация", name: "Ваше имя", password: "Пароль",
    no_account: "Нет аккаунта? Зарегистрируйтесь", have_account: "Уже есть аккаунт? Войдите",
    auth_side_t: "Быстрый заказ, горячая еда",
    auth_side_s: "С аккаунтом история и статус ваших заказов всегда под рукой.",
    welcome: (n) => `Добро пожаловать, ${n}`, logged_out: "Вы вышли из аккаунта",
    branches_title: "Филиалы", on_map: "Показать на карте",
    orders_title: "Мои заказы", order_n: (id) => `Заказ №${id}`,
    no_orders: "Заказов пока нет", no_orders_text: "Ваш первый заказ появится здесь.",
    st_new: "Принят", st_cooking: "Готовится", st_delivering: "В пути",
    st_done: "Доставлен", st_cancelled: "Отменён",
    footer_nav: "Разделы", footer_contact: "Контакты", footer_hours: "Время работы",
    footer_follow: "Мы в соцсетях",
    footer_tag: "Доставка горячей еды по всему Ташкенту.",
    footer_rights: "Все права защищены.",
    error: "Ошибка", error_generic: "Что-то пошло не так. Попробуйте ещё раз.",
  },
  en: {
    title: "Lavash — hot food delivery",
    nav_menu: "Menu", nav_branches: "Branches", nav_orders: "My orders",
    nav_admin: "Admin panel", nav_cart: "Cart", nav_login: "Log in", nav_logout: "Log out",
    currency: "UZS",
    hero1_t: "Hot lavash in 10 minutes", hero1_s: "Delivery across Zarbdar",
    hero2_t: "Family combo — enough for everyone", hero2_s: "4 lavash, fries and a drink at one price",
    hero_cta: "Order now",
    empty_menu: "The menu is empty for now.",
    add: "Add to cart", close: "Close",
    cart_title: "Cart", cart_empty: "Your cart is empty",
    cart_empty_hint: "Pick something from the menu and it will show up here.", to_menu: "Go to menu",
    subtotal: "Items", delivery: "Delivery", total: "Total",
    checkout: "Checkout",
    min_left: (a) => `${a} left to reach the minimum order`, min_ok: "Minimum order reached",
    order_details: "Delivery details", address: "Address",
    address_ph: "Street, building, apartment, landmark", phone: "Phone",
    payment: "Payment method", cash: "Cash", cash_hint: "Pay the courier",
    card: "Card (via terminal)", card_hint: "Your card is charged only on the courier's terminal. Not an online payment",
    comment: "Comment", comment_ph: "For example: sauce on the side",
    place_order: "Place order", your_order: "Your order",
    login_needed: "Log in to place an order.", login_link: "Log in or sign up",
    order_ok: "Order placed",
    login_title: "Log in", register_title: "Sign up", name: "Your name", password: "Password",
    no_account: "No account? Sign up", have_account: "Already have an account? Log in",
    auth_side_t: "Quick order, hot food",
    auth_side_s: "With an account, your order history and status are always at hand.",
    welcome: (n) => `Welcome, ${n}`, logged_out: "You are logged out",
    branches_title: "Branches", on_map: "View on map",
    orders_title: "My orders", order_n: (id) => `Order #${id}`,
    no_orders: "No orders yet", no_orders_text: "Your first order will appear here.",
    st_new: "Received", st_cooking: "Cooking", st_delivering: "On the way",
    st_done: "Delivered", st_cancelled: "Cancelled",
    footer_nav: "Pages", footer_contact: "Contact", footer_hours: "Opening hours",
    footer_follow: "Follow us",
    footer_tag: "Hot food delivery across Tashkent.",
    footer_rights: "All rights reserved.",
    error: "Error", error_generic: "Something went wrong. Please try again.",
  },
};

let lang = localStorage.getItem("lang");
if (!LANGS.includes(lang)) lang = "uz";

function t(key, ...args) {
  const v = I18N[lang][key] ?? I18N.uz[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}

// ---------------------------------------------------------------------------
// Yordamchilar
// ---------------------------------------------------------------------------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const $app = $("#app");

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (n) => Number(n).toLocaleString("ru-RU");
const fmt = (n) => `${num(n)} ${t("currency")}`;
// Sana: server UTC (belgisiz) beradi. Toshkent vaqti, raqamli ko'rinish (uz-UZ locale oy nomini "M11" deb buzadi)
const fmtDate = (iso) => new Date(String(iso).endsWith("Z") ? iso : iso + "Z").toLocaleString("ru-RU", {
  timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});
const priceHTML = (n) => `<span class="price">${num(n)}<small>${esc(t("currency"))}</small></span>`;
// href uchun: faqat ichki yo'l yoki http(s) — javascript: kabilar o'tmaydi
const safeHref = (u) => (/^(\/|#|https?:\/\/)/.test(u || "") && !String(u).startsWith("//") ? u : "#/");

let toastTimer;
function toast(msg, isError = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

// ---------------------------------------------------------------------------
// Rasm bo'lmaganda ko'rsatiladigan rasmlar (original, geometrik)
// ---------------------------------------------------------------------------
const ART = {
  lavash: `<g transform="rotate(-28 60 62)">
      <rect x="12" y="40" width="94" height="44" rx="22" fill="#E9C27E"/>
      <rect x="38" y="40" width="34" height="44" fill="#0E3B2E"/>
      <ellipse cx="100" cy="62" rx="10" ry="22" fill="#F6E4BC"/>
      <circle cx="98" cy="52" r="4.5" fill="#5FA83C"/><circle cx="101" cy="63" r="4.5" fill="#D9391E"/><circle cx="97" cy="72" r="4" fill="#FFB81C"/>
    </g>`,
  burger: `<path d="M22 54c0-18 17-30 38-30s38 12 38 30z" fill="#E9A94B"/>
      <circle cx="44" cy="40" r="2" fill="#F6E4BC"/><circle cx="62" cy="33" r="2" fill="#F6E4BC"/><circle cx="78" cy="42" r="2" fill="#F6E4BC"/>
      <path d="M16 58q6 8 12 0t12 0 12 0 12 0 12 0 12 0 12 0v4H16z" fill="#5FA83C"/>
      <rect x="18" y="64" width="84" height="12" rx="6" fill="#6B3A22"/>
      <rect x="18" y="78" width="84" height="6" rx="3" fill="#FFB81C"/>
      <path d="M20 86h80v4c0 8-8 12-16 12H36c-8 0-16-4-16-12z" fill="#E9A94B"/>`,
  combo: `<g fill="#FFB81C"><rect x="34" y="26" width="9" height="40" rx="2" transform="rotate(-8 38 46)"/><rect x="45" y="20" width="9" height="46" rx="2"/><rect x="57" y="24" width="9" height="42" rx="2" transform="rotate(4 61 45)"/><rect x="69" y="18" width="9" height="48" rx="2" transform="rotate(8 73 42)"/><rect x="80" y="28" width="9" height="38" rx="2" transform="rotate(14 84 47)"/></g>
      <path d="M28 58h64l-6 46H34z" fill="#D9391E"/><rect x="26" y="54" width="68" height="9" rx="3" fill="#B52D17"/>
      <path d="M52 76h16l-3 14H55z" fill="#FFB81C" opacity=".9"/>`,
  drinks: `<path d="M64 36V14h22" stroke="#FFB81C" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M34 42h52l-6 62H40z" fill="#fff" stroke="#0E3B2E" stroke-width="3" stroke-linejoin="round"/>
      <path d="M37 60h46l-2 20H39z" fill="#D9391E"/>
      <rect x="29" y="35" width="62" height="9" rx="4.5" fill="#0E3B2E"/>`,
  plate: `<circle cx="60" cy="62" r="40" fill="#fff" stroke="#0E3B2E" stroke-width="3"/><circle cx="60" cy="62" r="26" fill="#EDF1E8"/>
      <path d="M26 28v22M32 28v22M38 28v22M32 50v34" stroke="#0E3B2E" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(-14 4)"/>`,
};
const art = (slug) => `<svg viewBox="0 0 120 120" aria-hidden="true">${ART[slug] || ART.plate}</svg>`;

const ICON = {
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  x: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>`,
  cash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></svg>`,
};

// ---------------------------------------------------------------------------
// Holat
// ---------------------------------------------------------------------------
function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem("cart") || "{}");
    const cart = {};
    for (const [id, v] of Object.entries(raw)) {
      const qty = typeof v === "number" ? v : v?.qty; // eski format bilan moslik
      if (qty > 0) cart[id] = Math.min(qty, 50);
    }
    return cart;
  } catch { return {}; }
}

const state = {
  token: localStorage.getItem("token"),
  user: JSON.parse(localStorage.getItem("user") || "null"),
  cart: loadCart(), // faqat {mahsulotId: soni} — nomlar tilga qarab qayta olinadi
  products: [], categories: [], banners: [],
  settings: { delivery_fee: 10000, min_order: 30000, phone: "", work_hours: "", telegram: "", instagram: "" },
  catalogLang: null,
  next: null, // kirgandan keyin qaytiladigan sahifa
};

const catOf = (p) => state.categories.find((c) => c.id === p.category_id);
const productById = (id) => state.products.find((p) => p.id === +id);

async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json", "Accept-Language": lang };
  if (state.token) headers.Authorization = "Bearer " + state.token;
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error(t("error_generic")); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.token) logout(true);
    const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : data.detail;
    throw new Error(detail || t("error_generic"));
  }
  return data;
}

async function loadCatalog() {
  if (state.catalogLang === lang && state.products.length) return;
  const [categories, products, banners, settings] = await Promise.all([
    api("/categories"), api("/products"), api("/banners"), api("/settings"),
  ]);
  Object.assign(state, { categories, products, banners, settings, catalogLang: lang });
  for (const id of Object.keys(state.cart)) {
    if (!productById(id)) delete state.cart[id]; // menyudan olib tashlangan taomlar
  }
  renderChrome();
  onCartChange();
}

// ---------------------------------------------------------------------------
// Sarlavha, pastki qism, til
// ---------------------------------------------------------------------------
function applyStatic() {
  document.documentElement.lang = lang;
  document.title = t("title");
  $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  updateLangDropdown();
}

function renderChrome() {
  const phone = $("#hdr-phone");
  const p = state.settings.phone || "";
  phone.textContent = p;
  phone.href = p ? "tel:" + p.replace(/[^\d+]/g, "") : "#/";
  phone.hidden = !p;
  renderFooter();
}

function renderFooter() {
  const s = state.settings;
  const social = [
    s.telegram && `<a href="${esc(safeHref(s.telegram))}" target="_blank" rel="noopener">Telegram</a>`,
    s.instagram && `<a href="${esc(safeHref(s.instagram))}" target="_blank" rel="noopener">Instagram</a>`,
  ].filter(Boolean).join("");
  $("#footer").innerHTML = `
    <div class="wrap">
      <div class="foot-grid">
        <div><div class="word">Akcha Burger</div><p>${esc(t("footer_tag"))}</p></div>
        <div><h4>${esc(t("footer_nav"))}</h4>
          <a href="#/">${esc(t("nav_menu"))}</a><a href="#/branches">${esc(t("nav_branches"))}</a>
          <a href="#/orders">${esc(t("nav_orders"))}</a></div>
        <div><h4>${esc(t("footer_contact"))}</h4>
          ${s.phone ? `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>` : ""}
          ${s.work_hours ? `<p>${esc(t("footer_hours"))}: ${esc(s.work_hours)}</p>` : ""}</div>
        <div>${social ? `<h4>${esc(t("footer_follow"))}</h4>${social}` : ""}</div>
      </div>
      <div class="foot-bottom">© ${new Date().getFullYear()} Akcha Burger. ${esc(t("footer_rights"))}</div>
    </div>`;
}

function renderNav() {
  const logged = !!state.user;
  $("#nav-login").hidden = logged;
  $("#nav-logout").hidden = !logged;
  $("#nav-orders").hidden = !logged;
  $("#nav-admin").hidden = !(logged && state.user.is_admin);
}

function updateNavActive(path) {
  $$(".main-nav a[data-route]").forEach((a) => a.classList.toggle("active", a.dataset.route === path));
}

function fitHeader() {
  document.documentElement.style.setProperty("--header-h", $("#header").offsetHeight + "px");
}

function changeLanguage(newLang) {
  if (!LANGS.includes(newLang) || newLang === lang) return;
  lang = newLang;
  localStorage.setItem("lang", lang);
  applyStatic();
  router();
  if (drawerOpen()) renderDrawer();
  closeModal();
}

// ---------------------------------------------------------------------------
// Kirish / chiqish
// ---------------------------------------------------------------------------
function setAuth(token, user) {
  state.token = token; state.user = user;
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  renderNav();
}
function logout(silent) {
  state.token = null; state.user = null;
  localStorage.removeItem("token"); localStorage.removeItem("user");
  renderNav();
  if (!silent) toast(t("logged_out"));
  location.hash = "#/";
}
$("#nav-logout").onclick = () => logout();

// ---------------------------------------------------------------------------
// Savat
// ---------------------------------------------------------------------------
function cartLines() {
  const lines = [];
  for (const [id, qty] of Object.entries(state.cart)) {
    const p = productById(id);
    if (p) lines.push({ p, qty });
  }
  return lines;
}
const cartSubtotal = () => cartLines().reduce((s, l) => s + l.p.price * l.qty, 0);
const cartCount = () => Object.values(state.cart).reduce((s, q) => s + q, 0);

function ctlHTML(p) {
  const q = state.cart[p.id];
  if (!q) return `<button class="add-btn" data-act="add" data-id="${p.id}" aria-label="${esc(t("add"))}: ${esc(p.name)}">${ICON.plus}</button>`;
  return `<div class="stepper">
    <button data-act="dec" data-id="${p.id}" aria-label="−">−</button><b>${q}</b>
    <button data-act="inc" data-id="${p.id}" aria-label="+">+</button></div>`;
}

function onCartChange(bump) {
  localStorage.setItem("cart", JSON.stringify(state.cart));
  const count = cartCount();
  $("#cart-count").textContent = count;
  $("#cart-total").textContent = count && state.products.length ? fmt(cartSubtotal()) : "";
  $$("[data-ctl]").forEach((el) => {
    const p = productById(el.dataset.ctl);
    if (p) el.innerHTML = ctlHTML(p);
  });
  if (drawerOpen()) renderDrawer();
  const sum = $("#checkout-summary");
  if (sum) {
    if (!count) router(); else sum.innerHTML = summaryHTML();
  }
  if (bump && !REDUCED) {
    const b = $("#cart-btn");
    b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  }
}
function addToCart(id) {
  state.cart[id] = Math.min((state.cart[id] || 0) + 1, 50);
  onCartChange(true);
}
function changeQty(id, d) {
  if (!state.cart[id]) return;
  state.cart[id] = Math.min(state.cart[id] + d, 50);
  if (state.cart[id] <= 0) delete state.cart[id];
  onCartChange();
}

// ---- Yon panel ----
const drawer = $("#drawer");
const overlay = $("#overlay");
const drawerOpen = () => drawer.classList.contains("open");

function thumbHTML(p) {
  return p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : art(catOf(p)?.slug);
}

function renderDrawer() {
  const lines = cartLines();
  const s = state.settings;
  const sub = cartSubtotal();
  const left = Math.max(0, s.min_order - sub);
  const body = lines.length
    ? lines.map(({ p, qty }) => `
        <div class="line-item">
          <div class="thumb">${thumbHTML(p)}</div>
          <div><div class="nm">${esc(p.name)}</div><div class="pr">${fmt(p.price * qty)}</div></div>
          <div class="stepper">
            <button data-act="dec" data-id="${p.id}" aria-label="−">−</button><b>${qty}</b>
            <button data-act="inc" data-id="${p.id}" aria-label="+">+</button>
          </div>
        </div>`).join("")
    : `<div class="empty">${art("plate")}<h3>${esc(t("cart_empty"))}</h3><div>${esc(t("cart_empty_hint"))}</div>
        <button class="btn dark" data-act="to-menu-close">${esc(t("to_menu"))}</button></div>`;
  const foot = lines.length ? `
    <div class="drawer-foot">
      <div class="minbar">${left > 0 ? esc(t("min_left", fmt(left))) : esc(t("min_ok"))}
        <div class="track"><div class="fill" style="width:${Math.min(100, (sub / s.min_order) * 100)}%"></div></div></div>
      <div class="sum-row"><span>${esc(t("subtotal"))}</span><span>${fmt(sub)}</span></div>
      <div class="sum-row"><span>${esc(t("delivery"))}</span><span>${fmt(s.delivery_fee)}</span></div>
      <div class="sum-row total"><span>${esc(t("total"))}</span><span>${fmt(sub + s.delivery_fee)}</span></div>
      <button class="btn dark block" style="margin-top:14px" data-act="go-checkout" ${left > 0 ? "disabled" : ""}>${esc(t("checkout"))}</button>
    </div>` : "";
  drawer.innerHTML = `
    <div class="drawer-head"><h2>${esc(t("cart_title"))}</h2>
      <button class="icon-btn" data-act="close-cart" aria-label="${esc(t("close"))}">${ICON.x}</button></div>
    <div class="drawer-body">${body}</div>${foot}`;
}

function openCart() {
  renderDrawer();
  overlay.hidden = false;
  requestAnimationFrame(() => { overlay.classList.add("show"); drawer.classList.add("open"); });
  drawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("lock");
  setTimeout(() => $(".drawer-head .icon-btn", drawer)?.focus(), 50);
}
function closeCart() {
  overlay.classList.remove("show");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lock");
  setTimeout(() => { if (!drawerOpen()) overlay.hidden = true; }, 260);
}
overlay.addEventListener("click", closeCart);

// ---- Taom oynasi ----
const modal = $("#modal");
// Rasm ustiga sichqoncha olib borilsa kattalashadi va kursor ortidan suriladi
function enableZoom(pic) {
  const img = pic && pic.querySelector("img");
  if (!img || !matchMedia("(any-hover: hover)").matches) return;
  pic.classList.add("zoomable");
  pic.addEventListener("mouseenter", () => pic.classList.add("zooming"));
  pic.addEventListener("mousemove", (e) => {
    const r = pic.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    img.style.transformOrigin = `${x}% ${y}%`;      // kattalashish markazi = kursor
  });
  pic.addEventListener("mouseleave", () => {
    pic.classList.remove("zooming");
    img.style.transformOrigin = "50% 50%";
  });
}
function openProduct(id) {
  const p = productById(id);
  if (!p) return;
  modal.innerHTML = `
    <div class="modal-box">
      <button class="icon-btn close" data-act="close-modal" aria-label="${esc(t("close"))}">${ICON.x}</button>
      <div class="pic">${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : art(catOf(p)?.slug)}</div>
      <div class="body">
        <h2>${esc(p.name)}</h2>
        <p class="muted" style="margin:0">${esc(p.description)}</p>
        <div class="buy">${priceHTML(p.price)}<div data-ctl="${p.id}">${ctlHTML(p)}</div></div>
      </div>
    </div>`;
  modal.hidden = false;
  document.body.classList.add("lock");
  
  enableZoom($(".pic", modal));
}
function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  modal.innerHTML = "";
  if (!drawerOpen()) document.body.classList.remove("lock");
}
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!modal.hidden) closeModal(); else if (drawerOpen()) closeCart();
});

// ---------------------------------------------------------------------------
// Slayder
// ---------------------------------------------------------------------------
let slideIdx = 0, slideTimer = null, slideCount = 0;

function heroArt(variant) {
  const bg = variant === "green" ? "#16513F" : "#FFD66B";
  const dot = variant === "green" ? "#FFB81C" : "#0E3B2E";
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="58" fill="${bg}"/>
    <circle cx="18" cy="26" r="3" fill="${dot}" opacity=".7"/><circle cx="104" cy="30" r="2.4" fill="${dot}" opacity=".7"/>
    <circle cx="100" cy="98" r="3.4" fill="${dot}" opacity=".7"/><circle cx="14" cy="92" r="2.2" fill="${dot}" opacity=".7"/>
    ${ART.lavash}</svg>`;
}

function slidesData() {
  if (state.banners.length) {
    return state.banners.map((b, i) => ({ title: b.title, sub: b.subtitle, img: b.image_url, link: b.link, tone: i % 2 ? "saffron" : "green" }));
  }
  return [
    { title: t("hero1_t"), sub: t("hero1_s"), img: "", link: "", tone: "green" },
    { title: t("hero2_t"), sub: t("hero2_s"), img: "", link: "", tone: "saffron" },
  ];
}

function sliderHTML() {
  const data = slidesData();
  slideCount = data.length;
  const slides = data.map((s, i) => {
    const cls = s.img ? "photo" : s.tone;
    const style = s.img ? ` style="background-image:url('${esc(s.img).replace(/'/g, "%27")}')"` : "";
    const cta = s.link && s.link !== "#/"
      ? `<a class="btn" href="${esc(safeHref(s.link))}">${esc(t("hero_cta"))}</a>`
      : `<button class="btn" data-act="to-menu">${esc(t("hero_cta"))}</button>`;
    return `<div class="slide ${cls}" data-tone="${s.img ? "green" : s.tone}"${style} ${i ? 'aria-hidden="true"' : ""}>
      <div class="slide-text"><h2>${esc(s.title)}</h2>${s.sub ? `<p>${esc(s.sub)}</p>` : ""}${cta}</div>
      ${s.img ? "" : `<div class="slide-art">${heroArt(s.tone)}</div>`}</div>`;
  }).join("");
  const dots = slideCount > 1
    ? `<div class="dots">${data.map((_, i) => `<button data-act="slide" data-i="${i}" aria-label="${i + 1}" aria-current="${i === 0}"></button>`).join("")}</div>` : "";
  return `<div class="slider" id="slider"><div class="slides" id="slides">${slides}</div>${dots}</div>`;
}

function goSlide(i) {
  slideIdx = i;
  const slides = $("#slides");
  if (!slides) return;
  slides.style.transform = `translateX(-${i * 100}%)`;
  $$(".slide", slides).forEach((s, k) => s.setAttribute("aria-hidden", k === i ? "false" : "true"));
  $$(".dots button").forEach((b, k) => b.setAttribute("aria-current", k === i));
  $("#slider").classList.toggle("on-saffron", $$(".slide", slides)[i].dataset.tone === "saffron");
  startSlider(false);
}
function startSlider(reset = true) {
  clearInterval(slideTimer);
  if (reset) slideIdx = 0;
  if (slideCount > 1 && !REDUCED) slideTimer = setInterval(() => goSlide((slideIdx + 1) % slideCount), 6500);
}
function stopSlider() { clearInterval(slideTimer); slideTimer = null; }

// ---------------------------------------------------------------------------
// Sahifalar
// ---------------------------------------------------------------------------
let spy = null;

function cardHTML(p) {
  const slug = catOf(p)?.slug;
  return `<article class="card">
    <button class="pic" data-act="open-product" data-id="${p.id}" aria-label="${esc(p.name)}">
      ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : art(slug)}</button>
    <div class="info">
      <h3>${esc(p.name)}</h3>
      <p class="desc">${esc(p.description)}</p>
      <div class="buy">${priceHTML(p.price)}<div data-ctl="${p.id}">${ctlHTML(p)}</div></div>
    </div></article>`;
}

function pageMenu() {
  const sections = state.categories
    .map((c) => ({ c, items: state.products.filter((p) => p.category_id === c.id) }))
    .filter((s) => s.items.length);
  if (!sections.length) {
    $app.innerHTML = `<div class="wrap page"><div class="empty">${art("plate")}<h3>${esc(t("empty_menu"))}</h3></div></div>`;
    return;
  }
  $app.innerHTML = `
    <div class="wrap hero">${sliderHTML()}</div>
    <div class="catbar"><div class="wrap"><div class="chips" id="chips">
      ${sections.map((s, i) => `<button class="chip ${i ? "" : "active"}" data-act="cat" data-slug="${esc(s.c.slug)}">${esc(s.c.name)}</button>`).join("")}
    </div></div></div>
    <div class="wrap page" style="padding-top:0">
      ${sections.map((s) => `<section class="menu-section" id="cat-${esc(s.c.slug)}" data-slug="${esc(s.c.slug)}">
        <h2>${esc(s.c.name)}</h2><div class="grid">${s.items.map(cardHTML).join("")}</div></section>`).join("")}
    </div>`;
  goSlide(0);
  startSlider();
  observeSections();
}

function observeSections() {
  const offset = $("#header").offsetHeight + 90;
  spy = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      $$(".chip").forEach((c) => {
        const on = c.dataset.slug === en.target.dataset.slug;
        c.classList.toggle("active", on);
        if (on) { // chip ko'rinib turishi uchun gorizontal siljitish
          const box = $("#chips");
          box.scrollTo({ left: c.offsetLeft - box.clientWidth / 2 + c.clientWidth / 2, behavior: REDUCED ? "auto" : "smooth" });
        }
      });
    }
  }, { rootMargin: `-${offset}px 0px -65% 0px` });
  $$(".menu-section").forEach((s) => spy.observe(s));
}

function summaryHTML() {
  const lines = cartLines();
  const s = state.settings;
  const sub = cartSubtotal();
  return `<h3 style="font-size:18px;margin-bottom:14px">${esc(t("your_order"))}</h3>
    ${lines.map(({ p, qty }) => `<div class="line-item" style="grid-template-columns:48px 1fr auto;padding:10px 0">
      <div class="thumb" style="width:48px;height:48px;border-radius:12px">${thumbHTML(p)}</div>
      <div><div class="nm">${esc(p.name)}</div><div class="pr">${qty} × ${fmt(p.price)}</div></div>
      <b>${fmt(p.price * qty)}</b></div>`).join("")}
    <div style="margin-top:10px">
      <div class="sum-row"><span>${esc(t("subtotal"))}</span><span>${fmt(sub)}</span></div>
      <div class="sum-row"><span>${esc(t("delivery"))}</span><span>${fmt(s.delivery_fee)}</span></div>
      <div class="sum-row total"><span>${esc(t("total"))}</span><span>${fmt(sub + s.delivery_fee)}</span></div>
    </div>`;
}

function pageCheckout() {
  if (!cartCount()) {
    $app.innerHTML = `<div class="wrap page"><div class="empty">${art("plate")}<h3>${esc(t("cart_empty"))}</h3>
      <div>${esc(t("cart_empty_hint"))}</div><a class="btn dark" href="#/">${esc(t("to_menu"))}</a></div></div>`;
    return;
  }
  const min = state.settings.min_order;
  const tooLow = cartSubtotal() < min;
  $app.innerHTML = `<div class="wrap page">
    <h1 class="page-title">${esc(t("checkout"))}</h1>
    <div class="checkout">
      <form class="panel" id="order-form">
        ${state.token ? "" : `<div class="notice">${esc(t("login_needed"))} <a href="#/login" data-act="need-login">${esc(t("login_link"))}</a></div>`}
        <h3 style="font-size:18px;margin-bottom:18px">${esc(t("order_details"))}</h3>
        <label class="field"><span>${esc(t("address"))}</span>
          <input name="address" required minlength="5" maxlength="255" autocomplete="street-address" placeholder="${esc(t("address_ph"))}"></label>
        <label class="field"><span>${esc(t("phone"))}</span>
          <input name="phone" type="tel" required minlength="9" maxlength="20" autocomplete="tel" value="${esc(state.user?.phone || "")}" placeholder="+998 90 123 45 67"></label>
        <div class="field"><span>${esc(t("payment"))}</span></div>
        <div class="pay-grid">
          <label class="pay-opt"><input type="radio" name="payment_method" value="cash" checked>
            <span class="box">${ICON.cash}<span><b>${esc(t("cash"))}</b><small>${esc(t("cash_hint"))}</small></span></span></label>
          <label class="pay-opt"><input type="radio" name="payment_method" value="card">
            <span class="box">${ICON.card}<span><b>${esc(t("card"))}</b><small>${esc(t("card_hint"))}</small></span></span></label>
        </div>
        <label class="field"><span>${esc(t("comment"))}</span>
          <textarea name="comment" rows="3" maxlength="255" placeholder="${esc(t("comment_ph"))}"></textarea></label>
        <button class="btn dark block" id="place-btn" ${tooLow ? "disabled" : ""}>${esc(t("place_order"))}</button>
        ${tooLow ? `<p class="muted" style="margin:10px 0 0">${esc(t("min_left", fmt(min - cartSubtotal())))}</p>` : ""}
      </form>
      <aside class="panel summary" id="checkout-summary">${summaryHTML()}</aside>
    </div></div>`;

  $("[data-act='need-login']")?.addEventListener("click", () => { state.next = "#/checkout"; });
  $("#order-form").onsubmit = async (e) => {
    e.preventDefault();
    if (!state.token) { state.next = "#/checkout"; location.hash = "#/login"; return; }
    const btn = $("#place-btn");
    btn.disabled = true;
    const f = Object.fromEntries(new FormData(e.target));
    try {
      await api("/orders", {
        method: "POST",
        body: { items: cartLines().map((l) => ({ product_id: l.p.id, qty: l.qty })), ...f },
      });
      state.cart = {};
      onCartChange();
      toast(t("order_ok"));
      location.hash = "#/orders";
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
}

function pageLogin() {
  let mode = "login";
  const draw = () => {
    const isLogin = mode === "login";
    $app.innerHTML = `<div class="wrap page"><div class="auth">
      <div class="auth-side"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#16513F"/>${ART.lavash}</svg>
        <h2>${esc(t("auth_side_t"))}</h2><p>${esc(t("auth_side_s"))}</p></div>
      <div class="auth-form"><h1>${esc(t(isLogin ? "login_title" : "register_title"))}</h1>
        <form id="auth-form">
          ${isLogin ? "" : `<label class="field"><span>${esc(t("name"))}</span><input name="name" required minlength="2" autocomplete="name"></label>`}
          <label class="field"><span>${esc(t("phone"))}</span><input name="phone" type="tel" required minlength="9" autocomplete="tel" placeholder="+998 90 123 45 67"></label>
          <label class="field"><span>${esc(t("password"))}</span><input name="password" type="password" required minlength="6" autocomplete="${isLogin ? "current-password" : "new-password"}"></label>
          <button class="btn dark block">${esc(t(isLogin ? "login_title" : "register_title"))}</button>
        </form>
        <div class="switch"><button class="link-btn" id="switch">${esc(t(isLogin ? "no_account" : "have_account"))}</button></div>
      </div></div></div>`;
    $("#switch").onclick = () => { mode = isLogin ? "register" : "login"; draw(); };
    $("#auth-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        const data = await api(`/auth/${mode}`, { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
        setAuth(data.access_token, data.user);
        toast(t("welcome", data.user.name));
        const next = state.next || "#/";
        state.next = null;
        location.hash = next;
      } catch (err) { toast(err.message, true); }
    };
  };
  draw();
}

async function pageBranches() {
  const list = await api("/branches");
  $app.innerHTML = `<div class="wrap page"><h1 class="page-title">${esc(t("branches_title"))}</h1>
    <div class="grid">${list.map((b) => `<article class="card branch"><div class="info">
      <h3>${esc(b.name)}</h3>
      <div class="row">${ICON.pin}<span>${esc(b.address)}</span></div>
      <div class="row">${ICON.clock}<span>${esc(b.work_hours)}</span></div>
      ${b.phone ? `<div class="row">${ICON.phone}<a href="tel:${esc(b.phone.replace(/[^\d+]/g, ""))}">${esc(b.phone)}</a></div>` : ""}
      ${b.lat || b.lng ? `<a class="btn line" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${+b.lat}&mlon=${+b.lng}#map=17/${+b.lat}/${+b.lng}">${esc(t("on_map"))}</a>` : ""}
    </div></article>`).join("")}</div></div>`;
}

async function pageOrders() {
  if (!state.token) { state.next = "#/orders"; location.hash = "#/login"; return; }
  const orders = await api("/orders/my");
  const body = orders.length ? orders.map((o) => {
    const at = STEPS.indexOf(o.status);
    return `<article class="order-card">
      <div class="order-top"><div><h3>${esc(t("order_n", o.id))}</h3>
        <div class="muted">${esc(fmtDate(o.created_at))} · ${esc(o.address)}</div></div>
        <span class="badge ${esc(o.status)}">${esc(t("st_" + o.status))}</span></div>
      ${o.status === "cancelled" ? "" : `<div class="steps">${STEPS.map((s, i) => `<div class="${i <= at ? "on" : ""}">${esc(t("st_" + s))}</div>`).join("")}</div>`}
      <ul class="order-items">${o.items.map((i) => `<li><span>${esc(i.name)} × ${i.qty}</span><span>${fmt(i.price * i.qty)}</span></li>`).join("")}</ul>
      <div class="order-foot"><span>${esc(t("total"))}</span><span>${fmt(o.total)}</span></div></article>`;
  }).join("") : `<div class="empty">${art("plate")}<h3>${esc(t("no_orders"))}</h3><div>${esc(t("no_orders_text"))}</div>
      <a class="btn dark" href="#/">${esc(t("to_menu"))}</a></div>`;
  $app.innerHTML = `<div class="wrap page"><h1 class="page-title">${esc(t("orders_title"))}</h1>${body}</div>`;
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
const routes = {
  "/": pageMenu, "/checkout": pageCheckout, "/login": pageLogin,
  "/branches": pageBranches, "/orders": pageOrders,
};
let routeToken = 0;
let lastPath = null;

async function router() {
  const mine = ++routeToken;
  const path = location.hash.replace(/^#/, "") || "/";
  const changed = path !== lastPath;
  lastPath = path;
  stopSlider();
  spy?.disconnect(); spy = null;
  updateNavActive(path);
  try {
    await loadCatalog();
    if (mine !== routeToken) return; // tezda boshqa sahifaga o'tilgan
    await (routes[path] || pageMenu)();
  } catch (err) {
    $app.innerHTML = `<div class="wrap page"><div class="empty"><h3>${esc(t("error"))}</h3><div>${esc(err.message)}</div></div></div>`;
  }
  if (mine === routeToken && changed) window.scrollTo(0, 0); // til almashganda joyida qoladi
}

// ---------------------------------------------------------------------------
// Hodisalar (bitta joyda)
// ---------------------------------------------------------------------------
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const { act } = el.dataset;
  const id = +el.dataset.id;
  switch (act) {
    case "add": addToCart(id); break;
    case "inc": changeQty(id, 1); break;
    case "dec": changeQty(id, -1); break;
    case "open-cart": openCart(); break;
    case "close-cart": closeCart(); break;
    case "open-product": openProduct(id); break;
    case "close-modal": closeModal(); break;
    case "go-checkout": closeCart(); location.hash = "#/checkout"; break;
    case "to-menu-close": closeCart(); location.hash = "#/"; break;
    case "slide": goSlide(+el.dataset.i); break;
    case "to-menu":
      $(".menu-section")?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
      break;
    case "cat":
      document.getElementById("cat-" + el.dataset.slug)?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
      break;
  }
});

window.addEventListener("hashchange", router);
window.addEventListener("resize", fitHeader);


// ---------------------------------------------------------------------------
// Til tanlash menyusi
// ---------------------------------------------------------------------------
const LANG_LABELS = {
  uz: "O'zbekcha",
  ru: "Русский",
  en: "English",
};

function updateLangDropdown() {
  const selected = $("#selectedLang");
  const flag = $("#selectedFlag");
  if (!selected || !flag) return;

  selected.textContent = LANG_LABELS[lang];
  flag.src = `https://flagcdn.com/24x18/${lang === "en" ? "gb" : lang}.png`;

  $$(".lang-option").forEach((button) => {
    const active = button.dataset.lang === lang;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-selected", String(active));
  });
}

const langTrigger = $("#langTrigger");
const langMenu = $("#langMenu");

langTrigger?.addEventListener("click", () => {
  const isOpen = langMenu.classList.toggle("active");
  langTrigger.setAttribute("aria-expanded", String(isOpen));
});

langMenu?.addEventListener("click", (e) => {
  const button = e.target.closest(".lang-option");
  if (!button) return;
  changeLanguage(button.dataset.lang);
  langMenu.classList.remove("active");
  langTrigger.setAttribute("aria-expanded", "false");
  langTrigger.focus();
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".language-dropdown")) {
    langMenu?.classList.remove("active");
    langTrigger?.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    langMenu?.classList.remove("active");
    langTrigger?.setAttribute("aria-expanded", "false");
  }
});

applyStatic();
renderNav();
fitHeader();
onCartChange();
router();