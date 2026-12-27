const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const cart = new Map();
let WHATSAPP_NUMBER = "905XXXXXXXXX";

const storage = {
  read(key, fallback = []) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};

function applySavedContent() {
  const content = storage.read("yev_content", null);
  if (!content) return;
  if (content.whatsapp) WHATSAPP_NUMBER = content.whatsapp.replace(/\D/g, "");
  const heroTitle = document.querySelector(".hero h1");
  const heroDescription = document.querySelector(".hero-copy > p:not(.script)");
  if (heroTitle && content.heroTitle) heroTitle.textContent = content.heroTitle;
  if (heroDescription && content.heroDescription) heroDescription.textContent = content.heroDescription;
  if (content.serviceArea) {
    const serviceArea = [...document.querySelectorAll("footer p")].find((item) => item.textContent.includes("Gölbaşı") || item.textContent.includes("Dikmen"));
    if (serviceArea) serviceArea.textContent = content.serviceArea;
  }
}

function toast(message) {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("show"), 2800);
}

function openCart(open) {
  $("#cartDrawer").classList.toggle("open", open);
  $("#cartDrawer").setAttribute("aria-hidden", String(!open));
  $("#overlay").classList.toggle("show", open);
}

function updateCart() {
  const count = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
  $("#cartCount").textContent = String(count);
  $("#cartItems").innerHTML = [...cart.entries()].map(([name, item]) => `
    <div class="cart-item">
      <div><strong>${name}</strong><p>${item.quantity} × ₺${item.price.toLocaleString("tr-TR")}</p></div>
      <b>₺${(item.quantity * item.price).toLocaleString("tr-TR")}</b>
    </div>`).join("") || "<p>Sepetiniz henüz boş.</p>";
  const total = [...cart.values()].reduce((sum, item) => sum + item.quantity * item.price, 0);
  $("#cartTotal").textContent = `₺${total.toLocaleString("tr-TR")}`;
}

$$(".add-package").forEach((button) => button.addEventListener("click", () => {
  const name = button.dataset.package;
  const price = Number(button.dataset.price);
  const existing = cart.get(name);
  cart.set(name, { price, quantity: (existing?.quantity || 0) + 1 });
  updateCart();
  openCart(true);
}));

$$(".priority-card").forEach((card) => card.addEventListener("click", () => {
  $$(".priority-card").forEach((item) => {
    const selected = item === card;
    item.classList.toggle("selected", selected);
    item.setAttribute("aria-checked", String(selected));
    item.querySelector(".priority-action").textContent = selected ? "Seçildi" : "Seç";
  });
  const name = card.dataset.service;
  const serviceSelect = document.querySelector('#checkoutForm select[name="service"]');
  if (serviceSelect) {
    const option = [...serviceSelect.options].find((item) => item.value === name);
    if (option) serviceSelect.value = name;
  }
  try { localStorage.setItem("yev_selected_service", name); } catch {}
}));

$("#cartButton").addEventListener("click", () => openCart(true));
$("#closeCart").addEventListener("click", () => openCart(false));
$("#overlay").addEventListener("click", () => openCart(false));

$("#accountButton").addEventListener("click", () => $("#accountDialog").showModal());
$$("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => $("#accountDialog").close()));
$("#accountForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const accounts = storage.read("yev_accounts", []);
  const exists = accounts.some((account) => account.email === data.email);
  if (!exists) {
    accounts.push({ name: data.name, email: data.email });
    storage.write("yev_accounts", accounts);
  }
  $("#accountDialog").close();
  $("#accountButton").textContent = data.name;
  renderAdmin();
  toast(exists ? "Demo hesabınıza giriş yapıldı." : "Demo hesabınız oluşturuldu.");
});

$("#checkoutButton").addEventListener("click", () => {
  if (!cart.size) {
    toast("Önce bir paket seçin.");
    return;
  }
  openCart(false);
  $("#checkoutDialog").showModal();
});
$("#closeCheckout").addEventListener("click", () => $("#checkoutDialog").close());
$("#checkoutForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const reservations = storage.read("yev_requests", []);
  const packages = [...cart.entries()].map(([name, item]) => ({ name, quantity: item.quantity, price: item.price }));
  const request = {
    id: Date.now(),
    createdAt: new Date().toISOString(),
    ...data,
    packages,
    status: "Teklif Bekleniyor"
  };
  reservations.push(request);
  storage.write("yev_requests", reservations);
  const lines = [
    "Merhaba, teklif almak istiyorum.",
    `Ad Soyad: ${data.name}`,
    `Telefon: ${data.phone}`,
    `Adres: ${data.address}`,
    `Tarih: ${data.date}`,
    `Hizmet: ${data.service}`,
    `Paketler: ${packages.map((item) => `${item.name} (${item.quantity})`).join(", ")}`,
    `Notlar: ${data.notes || "-"}`
  ];
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  renderAdmin();
  toast("Talebiniz kaydedildi. WhatsApp teklif ekranına yönlendiriliyorsunuz.");
  setTimeout(() => window.open(whatsappUrl, "_blank", "noopener"), 500);
});

$("#adminButton").addEventListener("click", () => {
  window.location.href = "./admin/";
});

function renderAdmin() {
  const requests = storage.read("yev_requests", []);
  const accounts = storage.read("yev_accounts", []);
  $("#reservationCount").textContent = String(requests.length);
  $("#accountCount").textContent = String(accounts.length);
  $("#adminReservations").innerHTML = requests.length
    ? requests.slice().reverse().map((item) => `
      <article>
        <strong>${item.name}</strong>
        <span>${item.service} · ${item.date}</span>
        <p>${item.address} · ${item.phone}</p>
        <b>${item.status}</b>
      </article>`).join("")
    : "<p>Henüz teklif talebi yok.</p>";
}

$("#agentToggle").addEventListener("click", () => {
  const panel = $("#agentPanel");
  panel.classList.toggle("open");
  panel.setAttribute("aria-hidden", String(!panel.classList.contains("open")));
});
$("#closeAgent").addEventListener("click", () => $("#agentPanel").classList.remove("open"));
$("#agentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#agentInput");
  const question = input.value.trim();
  if (!question) return;
  $("#agentMessages").insertAdjacentHTML("beforeend", `<p class="user-message">${question.replace(/[<>]/g, "")}</p>`);
  input.value = "";
  const normalized = question.toLocaleLowerCase("tr-TR");
  let answer = "Paketler ve hizmetler hakkında yardımcı olabilirim. Kaç kişi için, hangi tarihte ve hangi hizmeti istediğinizi paylaşabilirsiniz?";
  if (normalized.includes("gölbaşı") || normalized.includes("dikmen") || normalized.includes("bölge")) answer = "Hizmet bölgesi Gölbaşı, Dikmen ve yakın çevredir.";
  else if (normalized.includes("yaprak")) answer = "Özel yaprak sarma siparişi alınır. Porsiyon sayısı, tarih ve adres için WhatsApp’tan teklif talebi oluşturabilirsiniz.";
  else if (normalized.includes("fiyat") || normalized.includes("paket")) answer = "Paketlerimiz Standart, Bereketli ve Premium seçenekleridir. Kesin teklif WhatsApp üzerinden ihtiyaçlara göre verilir.";
  else if (normalized.includes("ödeme") || normalized.includes("whatsapp") || normalized.includes("teklif")) answer = "Online ödeme alınmaz; hizmet kapsamına göre WhatsApp üzerinden teklif alınır.";
  setTimeout(() => $("#agentMessages").insertAdjacentHTML("beforeend", `<p>${answer}</p>`), 300);
});

const dateInput = document.querySelector('#checkoutForm input[name="date"]');
if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];
renderAdmin();
updateCart();
applySavedContent();
