const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const DEFAULT_PASSWORD = "admin123";
const ADMIN_PASSWORD_KEY = "yev_admin_password";

function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
}

function unlocked() {
  return sessionStorage.getItem("yev_admin_unlocked") === "1";
}

function showShell(show) {
  $("#loginScreen").hidden = show;
  $("#adminShell").hidden = !show;
  if (show) render();
}

$("#loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const password = read(ADMIN_PASSWORD_KEY, DEFAULT_PASSWORD);
  if (data.username === "admin" && data.password === password) {
    sessionStorage.setItem("yev_admin_unlocked", "1");
    showShell(true);
  } else {
    $("#loginError").textContent = "Kullanıcı adı veya şifre hatalı.";
  }
});

$("#logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem("yev_admin_unlocked");
  showShell(false);
});

$$(".nav-item").forEach((button) => button.addEventListener("click", () => {
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item === button));
  $$(".tab").forEach((tab) => tab.classList.remove("active"));
  $(`#tab-${button.dataset.tab}`).classList.add("active");
  const titles = { overview:"Genel Bakış", content:"İçerik Yönetimi", requests:"Teklif Talepleri", analytics:"Analitik", settings:"Ayarlar" };
  $("#pageTitle").textContent = titles[button.dataset.tab];
}));

function render() {
  const requests = read("yev_requests", []);
  const accounts = read("yev_accounts", []);
  $("#requestCount").textContent = String(requests.length);
  $("#accountCount").textContent = String(accounts.length);
  $("#pendingCount").textContent = String(requests.filter((item) => item.status === "Teklif Bekleniyor").length);

  const recent = requests.slice().reverse().slice(0, 5);
  $("#recentRequests").innerHTML = recent.length ? recent.map((item) => `
    <div class="request-row"><div><strong>${item.name}</strong><span>${item.service}</span></div><div>${item.date}</div><b>${item.status}</b></div>
  `).join("") : "<p class=\"empty\">Henüz teklif talebi yok.</p>";

  $("#requestTable").innerHTML = requests.slice().reverse().map((item) => `
    <tr><td>${item.name}<small>${item.phone}</small></td><td>${item.service}</td><td>${item.date}</td><td>${item.address}</td><td><span class="badge">${item.status}</span></td></tr>
  `).join("") || '<tr><td colspan="5" class="empty">Henüz teklif talebi yok.</td></tr>';

  const content = read("yev_content", {
    heroTitle:"Bizim özenimizle ev yapımı yemekler.",
    heroDescription:"Aylık ev mutfağı yönetimi, davet ve sofra organizasyonu ile dondurucu bankası hizmetleri Gölbaşı, Dikmen ve yakın çevrede.",
    whatsapp:"905XXXXXXXXX",
    serviceArea:"Gölbaşı · Dikmen ve yakın çevre"
  });
  const form = $("#contentForm");
  Object.entries(content).forEach(([key, value]) => {
    if (form.elements[key]) form.elements[key].value = value;
  });
  $("#gaId").value = read("yev_ga4_id", "");
}

$("#saveContent").addEventListener("click", () => {
  const data = Object.fromEntries(new FormData($("#contentForm")));
  write("yev_content", data);
  toast("İçerikler kaydedildi.");
});

$("#clearRequests").addEventListener("click", () => {
  if (!confirm("Tüm teklif taleplerini temizlemek istiyor musunuz?")) return;
  write("yev_requests", []);
  render();
  toast("Talepler temizlendi.");
});

$("#saveGa").addEventListener("click", () => {
  const id = $("#gaId").value.trim();
  if (id && !/^G-[A-Z0-9]+$/i.test(id)) {
    toast("GA4 ID biçimi G- ile başlamalı.");
    return;
  }
  write("yev_ga4_id", id);
  $("#analyticsNotice").textContent = id
    ? `${id} kaydedildi. Gerçek GA4 verilerini görüntülemek için Analytics Data API sunucu entegrasyonu gereklidir.`
    : "GA4 ölçüm ID'si kaldırıldı.";
  toast("Analitik ayarı kaydedildi.");
});

$("#securityForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const password = new FormData(event.currentTarget).get("password");
  if (!password || password.length < 6) return;
  write(ADMIN_PASSWORD_KEY, password);
  event.currentTarget.reset();
  toast("Admin şifresi güncellendi.");
});

showShell(unlocked());
