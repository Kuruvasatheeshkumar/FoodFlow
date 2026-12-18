
/* =========================
   FOODFLOW CART SYSTEM
========================= */

const CART_KEY = "foodflowCart";
const DELIVERY_FEE = 30;

// =========================
// TABLE INFORMATION
// =========================

const urlParams = new URLSearchParams(window.location.search);
const tableNumber = urlParams.get("table");

if (tableNumber) {
    localStorage.setItem("foodflowTableNumber", tableNumber);
}

const savedTableNumber = localStorage.getItem("foodflowTableNumber");
const cartTableInfo = document.getElementById("cart-table-info");

if (cartTableInfo && savedTableNumber) {
    cartTableInfo.textContent =
        `🪑 Ordering for Table ${savedTableNumber}`;
}

// =========================
// CART STORAGE
// =========================

function getCart() {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// =========================
// CART COUNT
// =========================

function updateCartCount() {
    const cart = getCart();

    const count = cart.reduce((total, item) => {
        return total + Number(item.quantity);
    }, 0);

    const countElement = document.getElementById("cart-count");

    if (countElement) {
        countElement.textContent = count;
    }
}

// =========================
// DISPLAY CART
// =========================

function renderCart() {
    const cartContainer = document.getElementById("cart-items");

    if (!cartContainer) return;

    const cart = getCart();

    updateCartCount();

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <h2>🛒 Your cart is empty</h2>
                <p>Add some delicious food from our menu.</p>
                <a href="menu.html">Explore Menu</a>
            </div>
        `;

        updateTotals([]);
        return;
    }

    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item">

            <img
                src="${item.image}"
                alt="${item.name}"
                class="cart-item-image"
                onerror="this.src='https://placehold.co/300x300/1b1b1b/ff8c42?text=FoodFlow'"
            >

            <div class="cart-item-details">

                <h3>${item.name}</h3>

                <p>
                    ${item.type === "veg" ? "🟢 Veg" : "🔴 Non-Veg"}
                </p>

                <div class="cart-item-price">
                    ₹${item.price}
                </div>

                <div class="quantity-controls">

                    <button
                        class="quantity-btn"
                        onclick="changeQuantity(${item.id}, -1)"
                    >−</button>

                    <span class="quantity-number">
                        ${item.quantity}
                    </span>

                    <button
                        class="quantity-btn"
                        onclick="changeQuantity(${item.id}, 1)"
                    >+</button>

                </div>

                <button
                    class="remove-item-btn"
                    onclick="removeItem(${item.id})"
                >
                    🗑 Remove
                </button>

            </div>

        </div>
    `).join("");

    updateTotals(cart);
}

// =========================
// CHANGE QUANTITY
// =========================

function changeQuantity(itemId, change) {
    let cart = getCart();

    const item = cart.find(item => String(item.id) === String(itemId));

    if (!item) return;

    item.quantity = Number(item.quantity) + change;

    if (item.quantity <= 0) {
        cart = cart.filter(item => String(item.id) !== String(itemId));
    }

    saveCart(cart);
    renderCart();
}

// =========================
// REMOVE ITEM
// =========================

function removeItem(itemId) {
    let cart = getCart();

    cart = cart.filter(item => String(item.id) !== String(itemId));

    saveCart(cart);
    renderCart();
}

// =========================
// CLEAR CART
// =========================

function clearCart() {
    const cart = getCart();

    if (cart.length === 0) {
        alert("Your cart is already empty.");
        return;
    }

    const confirmClear = confirm(
        "Are you sure you want to clear your cart?"
    );

    if (!confirmClear) return;

    saveCart([]);
    renderCart();
}

// =========================
// CALCULATE TOTALS
// =========================

function updateTotals(cart) {
    const subtotal = cart.reduce((total, item) => {
        return total +
            (Number(item.price) * Number(item.quantity));
    }, 0);

    const deliveryFee = cart.length > 0 ? DELIVERY_FEE : 0;
    const total = subtotal + deliveryFee;

    const subtotalElement = document.getElementById("subtotal");
    const deliveryElement = document.getElementById("delivery-fee");
    const totalElement = document.getElementById("total-price");

    if (subtotalElement) {
        subtotalElement.textContent = `₹${subtotal}`;
    }

    if (deliveryElement) {
        deliveryElement.textContent = `₹${deliveryFee}`;
    }

    if (totalElement) {
        totalElement.textContent = `₹${total}`;
    }
}

// =========================
// CHECKOUT
// =========================

function checkout() {
    const cart = getCart();

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Open payment page
    window.location.href = "payment.html";
}

// =========================
// EVENT LISTENERS
// =========================

const clearCartButton =
    document.getElementById("clear-cart-btn");

const checkoutButton =
    document.getElementById("checkout-btn");

if (clearCartButton) {
    clearCartButton.addEventListener("click", clearCart);
}

if (checkoutButton) {
    checkoutButton.addEventListener("click", checkout);
}

// =========================
// INITIALIZE
// =========================

renderCart();
updateCartCount();
