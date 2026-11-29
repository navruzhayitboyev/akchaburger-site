/* Lavash — admin panel (vanilla JS). Interfeys o'zbek tilida. */
"use strict";

const API = "/api";
const STATUS = { new: "Yangi", cooking: "Tayyorlanmoqda", delivering: "Yo'lda", done: "Yetkazildi", cancelled: "Bekor qilindi" };
const STATUS_ORDER = ["new", "cooking", "delivering", "done", "cancelled"];
const STATUS_COLOR = { new: "#ffb81c", cooking: "#2a6fdb", delivering: "#7b4fd1", done: "#1f8a55", cancelled: "#d9391e" };
const PAY = { cash: "Naqd", card: "Karta (terminal)" };
const LANG_NAMES = { uz: "O'zbekcha", ru: "Русский", en: "English" };
const POLL_MS = 30000;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (n) => Number(n || 0).toLocaleString("ru-RU");
const money = (n) => `${num(n)} so'm`;
const cssUrl = (u) => String(u).replace(/['"()\\\s]/g, (c) => encodeURIComponent(c));
const when = (iso) => {
  if (!iso) return "";
  const d = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  return d.toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
};
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const badge = (st) => `<span class="badge ${esc(st)}">${esc(STATUS[st] || st)}</span>`;

const state = { token: localStorage.getItem("token"), user: null, newCount: null, lastTotal: null, timers: [] };

let toastTimer;
function toast(msg, isError = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 4200 : 2400);
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const c = new Ctx(), o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.45);
    o.start(); o.stop(c.currentTime + 0.45);
  } catch { /* ovoz ishlamasa — muhim emas */ }
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------
async function api(path, { method = "GET", body, form } = {}) {
  const headers = { "Accept-Language": "uz" };
  if (state.token) headers.Authorization = "Bearer " + state.token;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(API + path, { method, headers, body: payload }); }
  catch { throw new Error("Serverga ulanib bo'lmadi. Backend ishlayotganini tekshiring."); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.token) { signOut("Seans tugadi, qaytadan kiring."); }
    let msg = data.detail;
    if (Array.isArray(msg)) msg = msg.map((d) => `${d.loc?.slice(-1)[0] ?? ""}: ${d.msg}`).join("; ");
    throw new Error(msg || "Xatolik yuz berdi");
  }
  return data;
}

// ---------------------------------------------------------------------------
// Kirish / chiqish
// ---------------------------------------------------------------------------
function showLogin(note) {
  stopTimers();
  $("#shell").hidden = true;
  $("#login-view").hidden = false;
  if (note) $("#login-note").textContent = note;
}
function signOut(note) {
  state.token = null; state.user = null;
  localStorage.removeItem("token"); localStorage.removeItem("user");
  showLogin(note || "Admin akkaunti bilan kiring.");
}
$("#logout").onclick = () => signOut();

$("#login-form").onsubmit = async (e) => {
  e.preventDefault();
  const btn = $("button", e.target);
  btn.disabled = true;
  try {
    const f = Object.fromEntries(new FormData(e.target));
    const data = await api("/auth/login", { method: "POST", body: f });
    if (!data.user.is_admin) throw new Error("Bu akkaunt admin emas.");
    state.token = data.access_token;
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    e.target.reset();
    boot(data.user);
  } catch (err) { toast(err.message, true); }
  btn.disabled = false;
};

// ---------------------------------------------------------------------------
// Oyna (modal) yordamchilari
// ---------------------------------------------------------------------------
const modalRoot = $("#modal-root");
let modalCleanup = null;

function closeModal() {
  modalRoot.innerHTML = "";
  document.body.classList.remove("lock");
  document.removeEventListener("keydown", onModalKey);
  modalCleanup = null;
}
function onModalKey(e) { if (e.key === "Escape") closeModal(); }

function openModal({ title, body, foot = "", size = "" }) {
  modalRoot.innerHTML = `<div class="modal"><div class="modal-box ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="x-btn" data-close aria-label="Yopish">×</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ""}</div></div>`;
  document.body.classList.add("lock");
  document.addEventListener("keydown", onModalKey);
  const back = $(".modal", modalRoot);
  back.addEventListener("mousedown", (e) => { if (e.target === back) closeModal(); });
  $("[data-close]", modalRoot).onclick = closeModal;
  return $(".modal-box", modalRoot);
}

/** Formali oyna: onSubmit(FormData, form) muvaffaqiyatli bo'lsa oyna yopiladi. */
function formModal({ title, fields, submitText = "Saqlash", onSubmit, size = "" }) {
  const box = openModal({
    title, size,
    body: `<form id="modal-form" novalidate>${fields}</form>`,
    foot: `<button class="btn line" type="button" data-close2>Bekor qilish</button>
           <button class="btn dark" type="submit" form="modal-form">${esc(submitText)}</button>`,
  });
  $("[data-close2]", box).onclick = closeModal;
  wireTabs(box);
  wireUploads(box);
  const form = $("#modal-form", box);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button[type=submit]", box);
    btn.disabled = true;
    try { await onSubmit(new FormData(form), form); closeModal(); }
    catch (err) { toast(err.message, true); btn.disabled = false; }
  };
  $("input:not([type=hidden]), select, textarea", form)?.focus();
  return box;
}

function confirmBox(message, okText = "Ha, o'chirish") {
  return new Promise((resolve) => {
    const box = openModal({
      title: "Tasdiqlang", size: "sm",
      body: `<p style="margin:0">${esc(message)}</p>`,
      foot: `<button class="btn line" data-no>Bekor qilish</button><button class="btn danger" data-yes>${esc(okText)}</button>`,
    });
    $("[data-no]", box).onclick = () => { closeModal(); resolve(false); };
    $("[data-yes]", box).onclick = () => { closeModal(); resolve(true); };
    $("[data-close]", box).addEventListener("click", () => resolve(false));
    $("[data-no]", box).focus();
  });
}

// ---- 3 tilli maydonlar ----
const langSuffix = (l) => (l === "uz" ? "" : "_" + l);

/** defs: [{name,label,textarea}], values: obyekt (name, name_ru, name_en...) */
function langFields(defs, values = {}) {
  const tabs = `<div class="tabs" role="tablist">${Object.keys(LANG_NAMES).map((l, i) =>
    `<button type="button" role="tab" data-lang-tab="${l}" class="${i ? "" : "on"}">${esc(LANG_NAMES[l])}</button>`).join("")}</div>`;
  const panels = Object.keys(LANG_NAMES).map((l, i) => `<div data-lang="${l}" ${i ? "hidden" : ""}>
    ${defs.map((d) => {
      const name = d.name + langSuffix(l);
      const val = esc(values[name] ?? "");
      const label = `${d.label} <small>(${LANG_NAMES[l]})</small>`;
      return `<label class="field"><span>${label}</span>${d.textarea
        ? `<textarea name="${name}" rows="3" maxlength="${d.max || 1000}">${val}</textarea>`
        : `<input name="${name}" value="${val}" maxlength="${d.max || 120}">`}</label>`;
    }).join("")}</div>`).join("");
  return tabs + panels;
}
function showLang(root, l) {
  $$("[data-lang-tab]", root).forEach((b) => b.classList.toggle("on", b.dataset.langTab === l));
  $$("[data-lang]", root).forEach((p) => (p.hidden = p.dataset.lang !== l));
}
function wireTabs(root) {
  $$("[data-lang-tab]", root).forEach((b) => (b.onclick = () => showLang(root, b.dataset.langTab)));
}
/** O'zbekcha maydon bo'sh bo'lsa shu tabga o'tib, xato beradi. */
function requireUz(form, name, label) {
  if (!form.elements[name].value.trim()) {
    showLang(form, "uz");
    form.elements[name].focus();
    throw new Error(`${label} (o'zbekcha) majburiy`);
  }
}

// ---- Rasm yuklash ----
function imageField(url = "", label = "Rasm") {
  return `<div class="field"><span>${esc(label)} <small>(JPG, PNG, WEBP — 5 MB gacha)</small></span>
    <div class="upload" data-upload>
      <div class="pic">${url ? `<img src="${esc(url)}" alt="">` : "Rasm yo'q"}</div>
      <div class="ctl">
        <input type="hidden" name="image_url" value="${esc(url)}">
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
        <button type="button" class="btn line sm" data-pick>Rasm tanlash</button>
        <button type="button" class="btn danger sm" data-clear ${url ? "" : "hidden"}>Rasmni olib tashlash</button>
        <small class="muted" data-state></small>
      </div></div></div>`;
}
function wireUploads(root) {
  $$("[data-upload]", root).forEach((box) => {
    const file = $("input[type=file]", box), hidden = $("input[name=image_url]", box);
    const pic = $(".pic", box), clear = $("[data-clear]", box), st = $("[data-state]", box);
    $("[data-pick]", box).onclick = () => file.click();
    clear.onclick = () => { hidden.value = ""; pic.textContent = "Rasm yo'q"; clear.hidden = true; };
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      st.textContent = "Yuklanmoqda…";
      try {
        const fd = new FormData();
        fd.append("file", f);
        const { url } = await api("/admin/upload", { method: "POST", form: fd });
        hidden.value = url;
        pic.innerHTML = `<img src="${esc(url)}" alt="">`;
        clear.hidden = false;
        st.textContent = "";
      } catch (err) { st.textContent = ""; toast(err.message, true); }
      file.value = "";
    };
  });
}

// ---------------------------------------------------------------------------
// Umumiy ko'rinish yordamchilari
// ---------------------------------------------------------------------------
const view = $("#view");
const loading = () => (view.innerHTML = `<div class="empty">Yuklanmoqda…</div>`);
const setActions = (html = "") => ($("#top-actions").innerHTML = html);
function stopTimers() { state.timers.forEach(clearInterval); state.timers = []; }
const tbl = (heads, rows, empty) => rows.length
  ? `<div class="table-wrap"><table><thead><tr>${heads.map((h) => `<th${h.startsWith(">") ? ' class="right"' : ""}>${esc(h.replace(/^>/, ""))}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`
  : `<div class="table-wrap"><div class="empty"><h3>${esc(empty[0])}</h3>${esc(empty[1] || "")}</div></div>`;

function failView(err, retry) {
  view.innerHTML = `<div class="card empty"><h3>Yuklab bo'lmadi</h3>${esc(err.message)}<br><br><button class="btn dark" id="retry">Qayta urinish</button></div>`;
  $("#retry").onclick = retry;
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
const DAYS = ["Yak", "Du", "Se", "Chor", "Pay", "Ju", "Sha"];
const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "") + " mln" : n >= 1000 ? Math.round(n / 1000) + " ming" : String(n));

function chartSVG(days) {
  const W = 640, H = 250, top = 30, bottom = 54, padX = 10;
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const bw = 54, gap = (W - padX * 2 - bw * days.length) / (days.length - 1);
  const ph = H - top - bottom;
  let g = [0, 0.5, 1].map((f) => `<line x1="0" x2="${W}" y1="${top + ph * (1 - f)}" y2="${top + ph * (1 - f)}"/>`).join("");
  days.forEach((d, i) => {
    const x = padX + i * (bw + gap);
    const h = d.revenue ? Math.max(4, (d.revenue / max) * ph) : 2;
    const y = top + ph - h;
    const wd = DAYS[new Date(d.date + "T00:00:00").getDay()];
    const isToday = i === days.length - 1;
    g += `<g><title>${esc(d.date)} — ${esc(money(d.revenue))}, ${d.orders} ta buyurtma</title>
      <rect class="bar ${isToday ? "today" : ""}" x="${x}" y="${y}" width="${bw}" height="${h}" rx="7"/>
      <text class="val" x="${x + bw / 2}" y="${y - 8}" text-anchor="middle">${d.revenue ? short(d.revenue) : ""}</text>
      <text x="${x + bw / 2}" y="${H - 28}" text-anchor="middle">${isToday ? "Bugun" : wd}</text>
      <text x="${x + bw / 2}" y="${H - 11}" text-anchor="middle">${d.orders} ta</text></g>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Oxirgi 7 kun tushumi">${g}</svg>`;
}

function orderRowMini(o) {
  return `<tr class="click" data-order="${o.id}"><td><b>#${o.id}</b></td><td>${esc(o.user_name)}<div class="sub">${esc(o.phone)}</div></td>
    <td class="nowrap">${money(o.total)}</td><td>${badge(o.status)}</td><td class="muted nowrap">${when(o.created_at)}</td></tr>`;
}

async function pageDashboard() {
  setActions();
  loading();
  const s = await api("/admin/stats");
  applyStats(s);
  const total = Object.values(s.by_status).reduce((a, b) => a + b, 0);
  const maxQty = Math.max(1, ...s.top_products.map((p) => p.qty));
  view.innerHTML = `
    <div class="kpis">
      <div class="card kpi"><div class="label">Bugungi buyurtmalar</div><div class="value">${s.today.orders}</div><div class="sub">Jami: ${num(s.total_orders)} ta</div></div>
      <div class="card kpi"><div class="label">Bugungi tushum</div><div class="value">${num(s.today.revenue)}<small>so'm</small></div><div class="sub">Jami: ${money(s.total_revenue)}</div></div>
      <div class="card kpi"><div class="label">O'rtacha chek</div><div class="value">${num(s.avg_check)}<small>so'm</small></div><div class="sub">Bekor qilinmaganlar bo'yicha</div></div>
      <div class="card kpi"><div class="label">Mijozlar</div><div class="value">${num(s.customers)}</div><div class="sub">+${s.new_customers_7d} oxirgi 7 kunda</div></div>
    </div>
    <div class="grid-2">
      <div class="card chart"><h2>Oxirgi 7 kunlik tushum</h2>${chartSVG(s.last_7_days)}</div>
      <div class="card"><h2>Buyurtmalar holati</h2>
        ${total ? `<div class="stack">${STATUS_ORDER.filter((k) => s.by_status[k]).map((k) => `<i style="width:${(s.by_status[k] / total) * 100}%;background:${STATUS_COLOR[k]}"></i>`).join("")}</div>
        <div class="legend">${STATUS_ORDER.map((k) => `<div><span class="dot" style="background:${STATUS_COLOR[k]}"></span>${esc(STATUS[k])}<b>${s.by_status[k] || 0}</b></div>`).join("")}</div>`
          : `<div class="empty">Hali buyurtmalar yo'q</div>`}
      </div>
    </div>
    <div class="grid-2 even">
      <div class="card"><h2>Eng ko'p sotilgan taomlar</h2>
        ${s.top_products.length ? `<div class="top-list">${s.top_products.map((p) => `<div class="top-item">
          <div class="nm"><span>${esc(p.name)}</span><span class="muted">${p.qty} ta · ${money(p.revenue)}</span></div>
          <div class="meter"><i style="width:${(p.qty / maxQty) * 100}%"></i></div></div>`).join("")}</div>` : `<div class="empty">Hali ma'lumot yo'q</div>`}
      </div>
      <div class="card"><h2>So'nggi buyurtmalar</h2>
        ${s.recent_orders.length ? `<div class="table-wrap" style="border:0"><table><tbody>${s.recent_orders.map(orderRowMini).join("")}</tbody></table></div>`
          : `<div class="empty">Hali buyurtmalar yo'q</div>`}
      </div>
    </div>`;
  $$("[data-order]", view).forEach((tr) => (tr.onclick = () => openOrder(s.recent_orders.find((o) => o.id === +tr.dataset.order), pageDashboard)));
}

// ---------------------------------------------------------------------------
// Buyurtmalar
// ---------------------------------------------------------------------------
const ordersUI = { status: "", q: "" };

function orderDetailHTML(o) {
  const itemsSum = o.items.reduce((a, i) => a + i.price * i.qty, 0);
  const geo = o.address.match(/(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  const map = geo ? ` <a href="https://www.openstreetmap.org/?mlat=${esc(geo[1])}&mlon=${esc(geo[2])}#map=17/${esc(geo[1])}/${esc(geo[2])}" target="_blank" rel="noopener" style="text-decoration:underline">xaritada</a>` : "";
  return `<dl class="detail-grid">
      <dt>Mijoz</dt><dd>${esc(o.user_name)}</dd>
      <dt>Telefon</dt><dd><a href="tel:${esc(o.phone.replace(/[^\d+]/g, ""))}" style="text-decoration:underline">${esc(o.phone)}</a></dd>
      <dt>Manzil</dt><dd>${esc(o.address)}${map}</dd>
      <dt>To'lov</dt><dd>${esc(PAY[o.payment_method] || o.payment_method)}</dd>
      ${o.comment ? `<dt>Izoh</dt><dd>${esc(o.comment)}</dd>` : ""}
      <dt>Vaqt</dt><dd>${when(o.created_at)}</dd>
      <dt>Holat</dt><dd>${badge(o.status)}</dd></dl>
    <ul class="items">
      ${o.items.map((i) => `<li><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join("")}
      <li><span class="muted">Yetkazib berish</span><span>${money(Math.max(0, o.total - itemsSum))}</span></li>
      <li class="total"><span>Jami</span><span>${money(o.total)}</span></li></ul>
    <div class="status-btns">${STATUS_ORDER.map((k) => `<button class="btn ${k === o.status ? "dark" : "line"} sm" data-set="${k}" ${k === o.status ? "disabled" : ""}>${esc(STATUS[k])}</button>`).join("")}</div>`;
}

function openOrder(order, onChange) {
  if (!order) return;
  const box = openModal({ title: `Buyurtma #${order.id}`, body: orderDetailHTML(order) });
  $$("[data-set]", box).forEach((b) => (b.onclick = async () => {
    try {
      await api(`/admin/orders/${order.id}`, { method: "PATCH", body: { status: b.dataset.set } });
      toast("Holat yangilandi");
      closeModal();
      onChange?.();
    } catch (err) { toast(err.message, true); }
  }));
}

async function pageOrders() {
  setActions();
  view.innerHTML = `
    <div class="toolbar"><div class="pills" id="pills"></div><span class="grow"></span>
      <input type="search" id="oq" placeholder="Telefon, manzil yoki №…" value="${esc(ordersUI.q)}" aria-label="Qidirish"></div>
    <div id="orders-list"><div class="empty">Yuklanmoqda…</div></div>`;
  let list = [];

  async function load(silent) {
    try {
      const qs = new URLSearchParams();
      if (ordersUI.status) qs.set("status", ordersUI.status);
      if (ordersUI.q) qs.set("q", ordersUI.q);
      const [orders, stats] = await Promise.all([api("/admin/orders?" + qs), api("/admin/stats")]);
      list = orders;
      applyStats(stats);
      draw(stats.by_status);
    } catch (err) { if (!silent) toast(err.message, true); }
  }
  function draw(counts) {
    const all = Object.values(counts).reduce((a, b) => a + b, 0);
    $("#pills").innerHTML = [["", "Hammasi", all], ...STATUS_ORDER.map((k) => [k, STATUS[k], counts[k] || 0])]
      .map(([k, label, n]) => `<button class="pill ${ordersUI.status === k ? "active" : ""}" data-st="${k}">${esc(label)}<small>${n}</small></button>`).join("");
    $$("[data-st]").forEach((b) => (b.onclick = () => { ordersUI.status = b.dataset.st; load(); }));
    $("#orders-list").innerHTML = tbl(
      ["№", "Vaqt", "Mijoz", "Manzil", "Taomlar", "To'lov", ">Jami", "Holat"],
      list.map((o) => `<tr class="click ${o.status === "new" ? "is-new" : ""}" data-order="${o.id}">
        <td><b>#${o.id}</b></td><td class="muted nowrap">${when(o.created_at)}</td>
        <td>${esc(o.user_name)}<div class="sub">${esc(o.phone)}</div></td>
        <td style="max-width:240px">${esc(o.address)}</td>
        <td class="muted">${o.items.reduce((a, i) => a + i.qty, 0)} ta</td>
        <td>${esc(PAY[o.payment_method] || o.payment_method)}</td>
        <td class="right nowrap"><b>${money(o.total)}</b></td>
        <td><select data-status="${o.id}" aria-label="Holat">${STATUS_ORDER.map((k) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${esc(STATUS[k])}</option>`).join("")}</select></td></tr>`),
      ["Buyurtmalar topilmadi", "Filtrni o'zgartirib ko'ring."]);
    $$("[data-order]").forEach((tr) => (tr.onclick = (e) => {
      if (e.target.closest("select")) return;
      openOrder(list.find((o) => o.id === +tr.dataset.order), () => load());
    }));
    $$("[data-status]").forEach((sel) => (sel.onchange = async () => {
      try {
        await api(`/admin/orders/${sel.dataset.status}`, { method: "PATCH", body: { status: sel.value } });
        toast("Holat yangilandi");
        load();
      } catch (err) { toast(err.message, true); load(); }
    }));
  }

  let t;
  $("#oq").oninput = (e) => { clearTimeout(t); t = setTimeout(() => { ordersUI.q = e.target.value.trim(); load(); }, 300); };
  await load();
  state.timers.push(setInterval(() => { if (!modalRoot.firstChild && document.activeElement?.tagName !== "SELECT") load(true); }, POLL_MS));
}

// ---------------------------------------------------------------------------
// Taomlar
// ---------------------------------------------------------------------------
const productsUI = { cat: "", q: "" };
const productPayload = (p, over = {}) => ({
  category_id: p.category_id, name: p.name, name_ru: p.name_ru, name_en: p.name_en,
  description: p.description, description_ru: p.description_ru, description_en: p.description_en,
  price: p.price, image_url: p.image_url, sort: p.sort, is_active: p.is_active, ...over,
});

async function pageProducts() {
  loading();
  const [products, cats] = await Promise.all([api("/admin/products"), api("/admin/categories")]);
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  setActions(`<button class="btn dark" id="add-product">+ Taom qo'shish</button>`);

  function draw() {
    const q = productsUI.q.toLowerCase();
    const rows = products.filter((p) => (!productsUI.cat || p.category_id === +productsUI.cat)
      && (!q || [p.name, p.name_ru, p.name_en].some((n) => n.toLowerCase().includes(q))));
    $("#plist").innerHTML = tbl(["", "Nomi", "Kategoriya", ">Narxi", "Menyuda", ""],
      rows.map((p) => `<tr>
        <td style="width:70px"><div class="thumb">${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : "rasm yo'q"}</div></td>
        <td><b>${esc(p.name)}</b><div class="sub">${esc([p.name_ru, p.name_en].filter(Boolean).join(" · "))}</div></td>
        <td>${esc(catName[p.category_id] || "—")}</td>
        <td class="right nowrap"><b>${money(p.price)}</b></td>
        <td><label class="switch" title="Menyuda ko'rsatish"><input type="checkbox" data-toggle="${p.id}" ${p.is_active ? "checked" : ""} aria-label="Menyuda"><i></i></label></td>
        <td><div class="actions"><button class="btn line sm" data-edit="${p.id}">Tahrirlash</button><button class="btn danger sm" data-del="${p.id}">O'chirish</button></div></td></tr>`),
      ["Taomlar topilmadi", "Yangi taom qo'shing yoki filtrni o'zgartiring."]);
    $$("[data-toggle]").forEach((c) => (c.onchange = async () => {
      const p = products.find((x) => x.id === +c.dataset.toggle);
      try {
        Object.assign(p, await api(`/admin/products/${p.id}`, { method: "PUT", body: productPayload(p, { is_active: c.checked }) }));
        toast(p.is_active ? "Menyuda ko'rsatiladi" : "Menyudan yashirildi");
      } catch (err) { c.checked = !c.checked; toast(err.message, true); }
    }));
    $$("[data-edit]").forEach((b) => (b.onclick = () => productForm(products.find((x) => x.id === +b.dataset.edit))));
    $$("[data-del]").forEach((b) => (b.onclick = async () => {
      const p = products.find((x) => x.id === +b.dataset.del);
      if (!(await confirmBox(`"${p.name}" ni o'chirasizmi?`))) return;
      try {
        const r = await api(`/admin/products/${p.id}`, { method: "DELETE" });
        toast(r.deleted ? "O'chirildi" : "Buyurtmalarda ishlatilgan — menyudan yashirildi");
        pageProducts();
      } catch (err) { toast(err.message, true); }
    }));
  }

  function productForm(p) {
    if (!cats.length) { toast("Avval kategoriya yarating", true); return; }
    const v = p || { category_id: productsUI.cat || cats[0].id, price: "", sort: 0, is_active: true, image_url: "" };
    formModal({
      title: p ? "Taomni tahrirlash" : "Yangi taom",
      fields: `${langFields([{ name: "name", label: "Nomi" }, { name: "description", label: "Tavsif", textarea: true }], v)}
        <div class="row2">
          <label class="field"><span>Kategoriya</span><select name="category_id">${cats.map((c) => `<option value="${c.id}" ${+v.category_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
          <label class="field"><span>Narxi (so'm)</span><input name="price" type="number" min="1" step="100" value="${esc(v.price)}"></label>
        </div>
        ${imageField(v.image_url)}
        <div class="row2">
          <label class="field"><span>Tartib raqami <small>(kichigi birinchi)</small></span><input name="sort" type="number" value="${esc(v.sort)}"></label>
          <label class="check" style="align-self:end;padding-bottom:22px"><input type="checkbox" name="is_active" ${v.is_active ? "checked" : ""}> Menyuda ko'rsatish</label>
        </div>`,
      onSubmit: async (fd, form) => {
        requireUz(form, "name", "Nomi");
        const price = parseInt(fd.get("price"), 10);
        if (!(price > 0)) throw new Error("Narx 0 dan katta bo'lishi kerak");
        const body = {
          category_id: +fd.get("category_id"),
          name: fd.get("name").trim(), name_ru: fd.get("name_ru").trim(), name_en: fd.get("name_en").trim(),
          description: fd.get("description").trim(), description_ru: fd.get("description_ru").trim(), description_en: fd.get("description_en").trim(),
          price, image_url: fd.get("image_url"), sort: parseInt(fd.get("sort"), 10) || 0, is_active: fd.get("is_active") === "on",
        };
        await api(p ? `/admin/products/${p.id}` : "/admin/products", { method: p ? "PUT" : "POST", body });
        toast("Saqlandi");
        pageProducts();
      },
    });
  }

  view.innerHTML = `<div class="toolbar">
      <input type="search" id="pq" placeholder="Nom bo'yicha qidirish…" value="${esc(productsUI.q)}" aria-label="Qidirish">
      <select id="pcat" aria-label="Kategoriya"><option value="">Barcha kategoriyalar</option>${cats.map((c) => `<option value="${c.id}" ${String(productsUI.cat) === String(c.id) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
    <div id="plist"></div>`;
  $("#pq").oninput = (e) => { productsUI.q = e.target.value.trim(); draw(); };
  $("#pcat").onchange = (e) => { productsUI.cat = e.target.value; draw(); };
  $("#add-product").onclick = () => productForm(null);
  draw();
}

// ---------------------------------------------------------------------------
// Kategoriyalar
// ---------------------------------------------------------------------------
async function pageCategories() {
  loading();
  const cats = await api("/admin/categories");
  setActions(`<button class="btn dark" id="add-cat">+ Kategoriya qo'shish</button>`);

  function form(c) {
    const v = c || { slug: "", sort: (cats.length + 1) };
    formModal({
      title: c ? "Kategoriyani tahrirlash" : "Yangi kategoriya",
      fields: `${langFields([{ name: "name", label: "Nomi", max: 80 }], v)}
        <div class="row2">
          <label class="field"><span>Slug <small>(lotin harf, raqam, '-')</small></span><input name="slug" value="${esc(v.slug)}" maxlength="80" placeholder="masalan: lavash"></label>
          <label class="field"><span>Tartib raqami</span><input name="sort" type="number" value="${esc(v.sort)}"></label>
        </div>`,
      onSubmit: async (fd, f) => {
        requireUz(f, "name", "Nomi");
        const body = {
          name: fd.get("name").trim(), name_ru: fd.get("name_ru").trim(), name_en: fd.get("name_en").trim(),
          slug: (fd.get("slug").trim() || slugify(fd.get("name"))).toLowerCase(), sort: parseInt(fd.get("sort"), 10) || 0,
        };
        if (body.slug.length < 2) throw new Error("Slug kamida 2 ta lotin harf yoki raqamdan iborat bo'lsin");
        await api(c ? `/admin/categories/${c.id}` : "/admin/categories", { method: c ? "PUT" : "POST", body });
        toast("Saqlandi");
        pageCategories();
      },
    });
  }

  view.innerHTML = tbl(["Tartib", "Nomi", "Ruscha / Inglizcha", "Slug", ">Taomlar", ""],
    cats.map((c) => `<tr><td>${c.sort}</td><td><b>${esc(c.name)}</b></td>
      <td class="muted">${esc([c.name_ru, c.name_en].filter(Boolean).join(" · ") || "—")}</td>
      <td><code>${esc(c.slug)}</code></td><td class="right">${c.products_count}</td>
      <td><div class="actions"><button class="btn line sm" data-edit="${c.id}">Tahrirlash</button><button class="btn danger sm" data-del="${c.id}">O'chirish</button></div></td></tr>`),
    ["Kategoriyalar yo'q", "Birinchi kategoriyani qo'shing."]);
  $("#add-cat").onclick = () => form(null);
  $$("[data-edit]").forEach((b) => (b.onclick = () => form(cats.find((c) => c.id === +b.dataset.edit))));
  $$("[data-del]").forEach((b) => (b.onclick = async () => {
    const c = cats.find((x) => x.id === +b.dataset.del);
    if (!(await confirmBox(`"${c.name}" kategoriyasini o'chirasizmi?`))) return;
    try { await api(`/admin/categories/${c.id}`, { method: "DELETE" }); toast("O'chirildi"); pageCategories(); }
    catch (err) { toast(err.message, true); }
  }));
}

// ---------------------------------------------------------------------------
// Bannerlar
// ---------------------------------------------------------------------------
async function pageBanners() {
  loading();
  const banners = await api("/admin/banners");
  setActions(`<button class="btn dark" id="add-banner">+ Banner qo'shish</button>`);

  function form(b) {
    const v = b || { image_url: "", link: "", sort: banners.length + 1, is_active: true };
    formModal({
      title: b ? "Bannerni tahrirlash" : "Yangi banner",
      fields: `${langFields([{ name: "title", label: "Sarlavha" }, { name: "subtitle", label: "Qisqa matn", max: 255 }], v)}
        ${imageField(v.image_url, "Fon rasmi")}
        <p class="muted" style="margin:-6px 0 14px;font-size:13px">Tavsiya: 1600×600 piksel. Matn rasmning chap tomonida o'qiladi, shuning uchun muhim joyni o'ngga qo'ying. Rasm yuklanmasa, rangli fon ishlatiladi.</p>
        <div class="row2">
          <label class="field"><span>Havola <small>(ixtiyoriy)</small></span><input name="link" value="${esc(v.link)}" maxlength="300" placeholder="https://… yoki #/branches"></label>
          <label class="field"><span>Tartib raqami</span><input name="sort" type="number" value="${esc(v.sort)}"></label>
        </div>
        <label class="check"><input type="checkbox" name="is_active" ${v.is_active ? "checked" : ""}> Saytda ko'rsatish</label>`,
      onSubmit: async (fd, f) => {
        requireUz(f, "title", "Sarlavha");
        const g = (k) => fd.get(k).trim();
        const body = {
          title: g("title"), title_ru: g("title_ru"), title_en: g("title_en"),
          subtitle: g("subtitle"), subtitle_ru: g("subtitle_ru"), subtitle_en: g("subtitle_en"),
          image_url: fd.get("image_url"), link: g("link"), sort: parseInt(fd.get("sort"), 10) || 0, is_active: fd.get("is_active") === "on",
        };
        await api(b ? `/admin/banners/${b.id}` : "/admin/banners", { method: b ? "PUT" : "POST", body });
        toast("Saqlandi");
        pageBanners();
      },
    });
  }

  view.innerHTML = banners.length ? `<div class="banners">${banners.map((b) => `<div class="card banner-card">
      <div class="banner-prev ${b.image_url ? "photo" : ""}" style="${b.image_url ? `background-image:url('${cssUrl(b.image_url)}')` : ""}"><span>${esc(b.title)}</span></div>
      <div class="banner-body"><div class="grow"><b>${esc(b.title)}</b><div class="muted" style="font-size:13px">Tartib: ${b.sort} ${b.is_active ? "" : '· <span class="badge off">Yashirin</span>'}</div></div>
        <button class="btn line sm" data-edit="${b.id}">Tahrirlash</button><button class="btn danger sm" data-del="${b.id}">O'chirish</button></div></div>`).join("")}</div>`
    : `<div class="card empty"><h3>Bannerlar yo'q</h3>Sayt bosh sahifasidagi slayder uchun banner qo'shing.</div>`;
  $("#add-banner").onclick = () => form(null);
  $$("[data-edit]").forEach((x) => (x.onclick = () => form(banners.find((b) => b.id === +x.dataset.edit))));
  $$("[data-del]").forEach((x) => (x.onclick = async () => {
    const b = banners.find((i) => i.id === +x.dataset.del);
    if (!(await confirmBox(`"${b.title}" bannerini o'chirasizmi?`))) return;
    try { await api(`/admin/banners/${b.id}`, { method: "DELETE" }); toast("O'chirildi"); pageBanners(); }
    catch (err) { toast(err.message, true); }
  }));
}

// ---------------------------------------------------------------------------
// Filiallar
// ---------------------------------------------------------------------------
async function pageBranches() {
  loading();
  const branches = await api("/admin/branches");
  setActions(`<button class="btn dark" id="add-branch">+ Filial qo'shish</button>`);

  function form(b) {
    const v = b || { phone: "", work_hours: "10:00 - 23:00", lat: 41.3111, lng: 69.2797 };
    formModal({
      title: b ? "Filialni tahrirlash" : "Yangi filial",
      fields: `${langFields([{ name: "name", label: "Nomi" }, { name: "address", label: "Manzil", max: 255 }], v)}
        <div class="row2">
          <label class="field"><span>Telefon</span><input name="phone" value="${esc(v.phone)}" maxlength="30" placeholder="+998 71 000 00 00"></label>
          <label class="field"><span>Ish vaqti</span><input name="work_hours" value="${esc(v.work_hours)}" maxlength="50"></label>
        </div>
        <div class="row2">
          <label class="field"><span>Kenglik (lat)</span><input name="lat" type="number" step="any" value="${esc(v.lat)}"></label>
          <label class="field"><span>Uzunlik (lng)</span><input name="lng" type="number" step="any" value="${esc(v.lng)}"></label>
        </div>
        <p class="muted" style="margin:-6px 0 0;font-size:13px">Koordinatani xaritadan nusxalang: xaritada joyni o'ng tugma bilan bosing va raqamlarni ko'chiring.</p>`,
      onSubmit: async (fd, f) => {
        requireUz(f, "name", "Nomi");
        requireUz(f, "address", "Manzil");
        const g = (k) => fd.get(k).trim();
        const lat = parseFloat(fd.get("lat")), lng = parseFloat(fd.get("lng"));
        if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) throw new Error("Koordinatalar noto'g'ri");
        const body = {
          name: g("name"), name_ru: g("name_ru"), name_en: g("name_en"),
          address: g("address"), address_ru: g("address_ru"), address_en: g("address_en"),
          phone: g("phone"), work_hours: g("work_hours"), lat, lng,
        };
        await api(b ? `/admin/branches/${b.id}` : "/admin/branches", { method: b ? "PUT" : "POST", body });
        toast("Saqlandi");
        pageBranches();
      },
    });
  }

  view.innerHTML = tbl(["Nomi", "Manzil", "Telefon", "Ish vaqti", ""],
    branches.map((b) => `<tr><td><b>${esc(b.name)}</b></td><td>${esc(b.address)}</td><td class="nowrap">${esc(b.phone)}</td><td class="nowrap">${esc(b.work_hours)}</td>
      <td><div class="actions"><button class="btn line sm" data-edit="${b.id}">Tahrirlash</button><button class="btn danger sm" data-del="${b.id}">O'chirish</button></div></td></tr>`),
    ["Filiallar yo'q", "Birinchi filialni qo'shing."]);
  $("#add-branch").onclick = () => form(null);
  $$("[data-edit]").forEach((x) => (x.onclick = () => form(branches.find((b) => b.id === +x.dataset.edit))));
  $$("[data-del]").forEach((x) => (x.onclick = async () => {
    const b = branches.find((i) => i.id === +x.dataset.del);
    if (!(await confirmBox(`"${b.name}" filialini o'chirasizmi?`))) return;
    try { await api(`/admin/branches/${b.id}`, { method: "DELETE" }); toast("O'chirildi"); pageBranches(); }
    catch (err) { toast(err.message, true); }
  }));
}

// ---------------------------------------------------------------------------
// Mijozlar
// ---------------------------------------------------------------------------
async function pageCustomers() {
  setActions();
  loading();
  const list = await api("/admin/customers");
  view.innerHTML = `<div class="toolbar"><input type="search" id="cq" placeholder="Ism yoki telefon…" aria-label="Qidirish"><span class="muted">Jami: ${list.length} ta</span></div><div id="clist"></div>`;
  const draw = (q = "") => {
    const rows = list.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q));
    $("#clist").innerHTML = tbl(["Ism", "Telefon", "Ro'yxatdan o'tgan", ">Buyurtmalar", ">Sarflagan"],
      rows.map((c) => `<tr><td><b>${esc(c.name)}</b></td><td><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a></td>
        <td class="muted nowrap">${when(c.created_at)}</td><td class="right">${c.orders_count}</td><td class="right nowrap">${money(c.total_spent)}</td></tr>`),
      ["Mijozlar topilmadi", "Mijozlar ro'yxatdan o'tgach shu yerda ko'rinadi."]);
  };
  $("#cq").oninput = (e) => draw(e.target.value.trim().toLowerCase());
  draw();
}

// ---------------------------------------------------------------------------
// Sozlamalar
// ---------------------------------------------------------------------------
async function pageSettings() {
  setActions();
  loading();
  const s = await api("/admin/settings");
  view.innerHTML = `<form class="card" id="settings-form" style="max-width:640px">
    <h2>Buyurtma</h2>
    <div class="row2">
      <label class="field"><span>Yetkazib berish narxi (so'm)</span><input name="delivery_fee" type="number" min="0" value="${esc(s.delivery_fee)}"></label>
      <label class="field"><span>Minimal buyurtma (so'm)</span><input name="min_order" type="number" min="0" value="${esc(s.min_order)}"></label>
    </div>
    <h2 style="margin-top:8px">Aloqa</h2>
    <div class="row2">
      <label class="field"><span>Telefon</span><input name="phone" value="${esc(s.phone)}" maxlength="40"></label>
      <label class="field"><span>Ish vaqti</span><input name="work_hours" value="${esc(s.work_hours)}" maxlength="50"></label>
    </div>
    <div class="row2">
      <label class="field"><span>Telegram havolasi</span><input name="telegram" value="${esc(s.telegram)}" placeholder="https://t.me/…"></label>
      <label class="field"><span>Instagram havolasi</span><input name="instagram" value="${esc(s.instagram)}" placeholder="https://instagram.com/…"></label>
    </div>
    <p class="muted" style="font-size:13px">Narxlar yangi buyurtmalarga darhol qo'llanadi: sayt ham, Telegram bot ham shu qiymatlarni o'qiydi. Adminga xabar boradigan chat ID <code>backend/.env</code> faylida (<code>ADMIN_CHAT_ID</code>).</p>
    <button class="btn dark">Saqlash</button></form>`;
  $("#settings-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("button", e.target);
    btn.disabled = true;
    try {
      const body = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, String(v).trim()]));
      await api("/admin/settings", { method: "PUT", body });
      toast("Saqlandi");
    } catch (err) { toast(err.message, true); }
    btn.disabled = false;
  };
}

// ---------------------------------------------------------------------------
// Yangi buyurtmalar bildirishi
// ---------------------------------------------------------------------------
function applyStats(s) {
  const n = s.by_status.new || 0;
  const badgeEl = $("#nav-badge");
  if (badgeEl) { badgeEl.textContent = n; badgeEl.hidden = !n; }
  if (state.newCount !== null && n > state.newCount) { toast("Yangi buyurtma keldi!"); beep(); }
  state.newCount = n;
  state.lastTotal = s.total_orders;
}
async function poll() {
  try {
    const s = await api("/admin/stats");
    const changed = state.lastTotal !== null && s.total_orders !== state.lastTotal;
    applyStats(s);
    if (changed && currentPage() === "dashboard" && !modalRoot.firstChild) pageDashboard();
  } catch { /* keyingi safar urinamiz */ }
}

// ---------------------------------------------------------------------------
// Yo'naltirish va ishga tushirish
// ---------------------------------------------------------------------------
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PAGES = {
  dashboard: { title: "Dashboard", run: pageDashboard, icon: I('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>') },
  orders: { title: "Buyurtmalar", run: pageOrders, icon: I('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'), badge: true },
  products: { title: "Taomlar", run: pageProducts, icon: I('<path d="M6 3v8a3 3 0 0 0 3 3v7M6 3v5M10 3v5M18 3c-2 2-3 5-3 8h3v10"/>') },
  categories: { title: "Kategoriyalar", run: pageCategories, icon: I('<path d="M3 12l9-9h7a2 2 0 0 1 2 2v7l-9 9z"/><circle cx="16" cy="8" r="1.5"/>') },
  banners: { title: "Bannerlar", run: pageBanners, icon: I('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>') },
  branches: { title: "Filiallar", run: pageBranches, icon: I('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>') },
  customers: { title: "Mijozlar", run: pageCustomers, icon: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>') },
  settings: { title: "Sozlamalar", run: pageSettings, icon: I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>') },
};
const currentPage = () => { const k = location.hash.replace(/^#\/?/, ""); return PAGES[k] ? k : "dashboard"; };

let routeSeq = 0;
async function route() {
  const key = currentPage();
  const mine = ++routeSeq;
  stopTimers();
  closeModal();
  closeSide();
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === key));
  $("#page-title").textContent = PAGES[key].title;
  document.title = `${PAGES[key].title} — Akcha Burger admin`;
  state.timers.push(setInterval(poll, POLL_MS));
  try { await PAGES[key].run(); }
  catch (err) { if (mine === routeSeq && state.token) failView(err, route); }
}

function closeSide() { $("#side").classList.remove("open"); $("#scrim").hidden = true; }
$("#menu-btn").onclick = () => { $("#side").classList.add("open"); $("#scrim").hidden = false; };
$("#scrim").onclick = closeSide;

function boot(user) {
  state.user = user;
  $("#login-view").hidden = true;
  $("#shell").hidden = false;
  $("#who").textContent = user.name;
  $("#nav").innerHTML = Object.entries(PAGES).map(([k, p]) =>
    `<a href="#/${k}" data-page="${k}">${p.icon}<span>${esc(p.title)}</span>${p.badge ? '<span class="badge" id="nav-badge" hidden>0</span>' : ""}</a>`).join("");
  state.newCount = null; state.lastTotal = null;
  route();
}

window.addEventListener("hashchange", () => { if (state.user) route(); });

(async function init() {
  if (!state.token) return showLogin();
  try {
    const me = await api("/auth/me");
    if (!me.is_admin) { showLogin("Bu akkaunt admin emas. Admin akkaunti bilan kiring."); return; }
    boot(me);
  } catch { showLogin(); }
})();
