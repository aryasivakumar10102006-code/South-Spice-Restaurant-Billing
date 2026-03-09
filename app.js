/* ======================================================
   AUTHENTICATION CHECK
====================================================== */

const loggedUser = localStorage.getItem("restaurant_user");

if (!loggedUser) {
  window.location.href = "login.html";
}

/* ====================================================== 
   CONSTANTS 
====================================================== */

const MENU_STORAGE_KEY = "restaurant_menu_items";
const SALES_STORAGE_KEY = "restaurant_sales";

/* ======================================================
   DEFAULT MENU
====================================================== */

const DEFAULT_MENU = [

    {
      id: "idly",
      name: "Idly",
      price: 20,
      image: "images/idly.jpeg",
      isAvailable: true
    },
    {
      id: "poori",
      name: "Poori",
      price: 40,
      image: "images/poori.jpeg",
      isAvailable: true
    },
    {
      id: "coffee",
      name: "Coffee",
      price: 25,
      image: "images/coffee.jpeg",
      isAvailable: true
    },
    
  { id: "dosa", name: "Dosa", price: 45, image: "images/dosa.jpeg", isAvailable: true },
  { id: "vada", name: "Vada", price: 15, image: "images/vada.jpeg", isAvailable: true },
  { id: "pazhampori", name: "Pazhampori", price: 20, image: "images/pazhampori.jpeg", isAvailable: true },
];

/* ======================================================
   STATE
====================================================== */

let menuItems = [];
let sales = [];
let cart = [];

/* ======================================================
   STORAGE HELPERS
====================================================== */

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ======================================================
   UTILITIES
====================================================== */

function formatCurrency(amount) {
  return `₹${amount.toFixed(2)}`;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.remove("hidden");

  setTimeout(() => {
    toast.classList.add("hidden");
  }, 1800);
}

/* ======================================================
   LOGOUT
====================================================== */

function logout() {
  localStorage.removeItem("restaurant_user");
  window.location.href = "login.html";
}

/* ======================================================
   NAVIGATION
====================================================== */

function setupNavigation() {
  const buttons = document.querySelectorAll(".nav-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;

      document.querySelectorAll(".section").forEach((sec) => {
        sec.classList.toggle("visible", sec.id === targetId);
      });

      buttons.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });
}

/* ======================================================
   MENU RENDER
====================================================== */

function renderMenu() {
  const grid = document.getElementById("menu-grid");
  if (!grid) return;

  grid.innerHTML = "";

  menuItems.forEach((item) => {
    const card = document.createElement("div");
    card.className = "menu-card";

    if (!item.isAvailable) card.classList.add("unavailable");

    card.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div class="menu-card-title">${item.name}</div>
      <div class="menu-card-footer">
        <span class="price">${formatCurrency(item.price)}</span>
        <button class="btn primary btn-add">Add</button>
      </div>
    `;

    if (item.isAvailable) {
      card.addEventListener("click", (e) => {
        if (e.target.closest(".btn-add")) return;
        addToCart(item.id);
      });

      card.querySelector(".btn-add").addEventListener("click", (e) => {
        e.stopPropagation();
        addToCart(item.id);
      });
    }

    grid.appendChild(card);
  });
}

/* ======================================================
   CART
====================================================== */

function findMenuItemById(id) {
  return menuItems.find((m) => m.id === id);
}

function addToCart(itemId) {
  const item = findMenuItemById(itemId);
  if (!item || !item.isAvailable) return;

  const existing = cart.find((c) => c.itemId === itemId);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      itemId,
      name: item.name,
      price: item.price,
      quantity: 1,
    });
  }

  renderCart();
  showToast(`${item.name} added to cart`);
}

function updateCartQuantity(itemId, delta) {
  const entry = cart.find((c) => c.itemId === itemId);
  if (!entry) return;

  entry.quantity += delta;

  if (entry.quantity <= 0) {
    cart = cart.filter((c) => c.itemId !== itemId);
  }

  renderCart();
}

function clearCart() {
  if (!cart.length) return;

  if (!confirm("Clear all items from the cart?")) return;

  cart = [];
  renderCart();
}

function calculateTotals() {
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { subtotal, tax: 0, total: subtotal };
}

function renderCart() {
  const emptyEl = document.getElementById("cart-empty");
  const table = document.getElementById("cart-table");
  const body = document.getElementById("cart-body");
  const totalEl = document.getElementById("cart-total");

  const btnPay = document.getElementById("btn-pay-now");
  const btnPrint = document.getElementById("btn-print-bill");
  const btnClear = document.getElementById("btn-clear-cart");

  if (!body) return;

  const hasItems = cart.length > 0;

  emptyEl.classList.toggle("hidden", hasItems);
  table.classList.toggle("hidden", !hasItems);

  btnPay.disabled = !hasItems;
  btnPrint.disabled = !hasItems;
  btnClear.disabled = !hasItems;

  body.innerHTML = "";

  cart.forEach((line) => {
    const tr = document.createElement("tr");

    const lineTotal = line.price * line.quantity;

    tr.innerHTML = `
      <td>${line.name}</td>
      <td>
        <div class="qty-controls">
          <button class="qty-btn" data-action="dec" data-id="${line.itemId}">-</button>
          <span>${line.quantity}</span>
          <button class="qty-btn" data-action="inc" data-id="${line.itemId}">+</button>
        </div>
      </td>
      <td>${formatCurrency(line.price)}</td>
      <td>${formatCurrency(lineTotal)}</td>
    `;

    body.appendChild(tr);
  });

  body.querySelectorAll(".qty-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      updateCartQuantity(id, action === "inc" ? 1 : -1);
    });
  });

  totalEl.textContent = formatCurrency(calculateTotals().total);
}

/* ======================================================
   PAYMENT MODAL
====================================================== */

function openQrModal() {
  const modal = document.getElementById("qr-modal");
  const amt = document.getElementById("qr-amount");

  amt.textContent = formatCurrency(calculateTotals().total);

  modal.classList.remove("hidden");
}

function setupQrModal() {
  const modal = document.getElementById("qr-modal");

  modal.addEventListener("click", (e) => {
    if (
      e.target.classList.contains("modal-backdrop") ||
      e.target.hasAttribute("data-close-modal")
    ) {
      modal.classList.add("hidden");
    }
  });
}

/* ======================================================
   BILLING
====================================================== */

function saveSaleAndPrint() {
  if (!cart.length) {
    alert("Cart is empty.");
    return;
  }

  const { subtotal, total } = calculateTotals();

  const sale = {
    id: `BILL-${Date.now()}`,
    createdAt: new Date(),
    items: cart.map((c) => ({ ...c })),
    subtotal,
    tax: 0,
    total,
  };

  sales.push(sale);

  writeStorage(SALES_STORAGE_KEY, sales);

  window.print();

  cart = [];
  renderCart();

  showToast("Bill saved");
}

/* ======================================================
   INITIALIZATION
====================================================== */

function init() {
  menuItems = readStorage(MENU_STORAGE_KEY, null) || DEFAULT_MENU.slice();

  if (!readStorage(MENU_STORAGE_KEY, null)) {
    writeStorage(MENU_STORAGE_KEY, menuItems);
  }

  sales = readStorage(SALES_STORAGE_KEY, []) || [];

  setupNavigation();
  renderMenu();
  renderCart();
  setupQrModal();

  document.getElementById("btn-clear-cart").addEventListener("click", clearCart);
  document.getElementById("btn-pay-now").addEventListener("click", openQrModal);
  document.getElementById("btn-print-bill").addEventListener("click", saveSaleAndPrint);
}

document.addEventListener("DOMContentLoaded", init);