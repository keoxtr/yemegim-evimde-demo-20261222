const $ = (selector) => document.querySelector(selector);
const cart = new Map();

function openCart(open) {
  $("#cartDrawer").classList.toggle("open", open);
  $("#cartDrawer").setAttribute("aria-hidden", String(!open));
  $("#overlay").classList.toggle("show", open);
}

function updateCart() {
  const count = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  $("#cartCount").textContent = String(count);
  $("#cartItems").innerHTML = [...cart.entries()].map(([name, item]) => `
    <div class="cart-item">
      <div><strong>${name}</strong><p>${item.quantity} × ₺${item.price}</p></div>
      <b>₺${item.quantity * item.price}</b>
    </div>`).join("") || "<p>Sepetiniz henüz boş.</p>";
  const total = [...cart.values()].reduce((sum, item) => sum + item.quantity * item.price, 0);
  $("#cartTotal").textContent = `₺${total.toLocaleString("tr-TR")}`;
}

document.querySelectorAll(".add-package").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.dataset.package;
    const price = Number(button.dataset.price);
    const existing = cart.get(name);
    cart.set(name, { price, quantity: (existing?.quantity || 0) + 1 });
    updateCart();
    openCart(true);
  });
});

$("#cartButton").addEventListener("click", () => openCart(true));
$("#closeCart").addEventListener("click", () => openCart(false));
$("#overlay").addEventListener("click", () => openCart(false));
$("#accountButton").addEventListener("click", () => $("#accountDialog").showModal());
document.querySelector("[data-close-dialog]").addEventListener("click", () => $("#accountDialog").close());
$("#accountForm").addEventListener("submit", (event) => {
  event.preventDefault();
  $("#accountDialog").close();
});

$("#agentToggle").addEventListener("click", () => {
  $("#agentPanel").classList.toggle("open");
  $("#agentPanel").setAttribute("aria-hidden", String(!$("#agentPanel").classList.contains("open")));
});
$("#closeAgent").addEventListener("click", () => $("#agentPanel").classList.remove("open"));
$("#agentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#agentInput");
  const question = input.value.trim();
  if (!question) return;
  $("#agentMessages").insertAdjacentHTML("beforeend", `<p class="user-message">${question.replace(/[<>]/g, "")}</p>`);
  input.value = "";
  setTimeout(() => {
    $("#agentMessages").insertAdjacentHTML("beforeend", "<p>Ekonomik, haftalık veya özel sofra paketleri için size uygun menüyü belirleyebiliriz. Kaç kişi için rezervasyon düşünüyorsunuz?</p>");
  }, 350);
});

let english = false;
$("#languageToggle").addEventListener("click", () => {
  english = !english;
  $("#languageToggle").textContent = english ? "EN" : "TR";
});

updateCart();
