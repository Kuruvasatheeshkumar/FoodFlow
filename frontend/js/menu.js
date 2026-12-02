
/* =========================
   FOODFLOW MENU
========================= */

// Detect table number from QR URL
const urlParams = new URLSearchParams(window.location.search);
const tableNumber = urlParams.get("table");

if (tableNumber) {
    localStorage.setItem("foodflowTableNumber", tableNumber);
}

if (tableNumber) {
    console.log("Customer is ordering from Table:", tableNumber);
}

// =========================
// DISPLAY TABLE NUMBER
// =========================

const tableInfo = document.getElementById("table-info");

if (tableInfo && tableNumber) {
    tableInfo.textContent = `🪑 You are ordering from Table ${tableNumber}`;
} else if (tableInfo) {
    tableInfo.textContent = "🍽️ Welcome to FoodFlow Restaurant";
}

// =========================
// FOOD DATA
// =========================

let menuItems = [];

// =========================
// CART STORAGE
// =========================

function getCart() {
    return JSON.parse(localStorage.getItem("foodflowCart")) || [];
}

function saveCart(cart) {
    localStorage.setItem("foodflowCart", JSON.stringify(cart));
}

// =========================
// FETCH MENU FROM BACKEND
// =========================

async function fetchMenu() {
    const menuGrid = document.getElementById("menu-grid");

    try {
        if (menuGrid) {
            menuGrid.innerHTML = "<p>Loading menu...</p>";
        }

       const response = await fetch("https://foodflow-mrnk.onrender.com/api/menu");

        if (!response.ok) {
            throw new Error("Failed to fetch menu");
        }

        const result = await response.json();

        if (result.success) {
            menuItems = result.data;
            console.log("Menu loaded from backend:", menuItems);
            filterMenu();
        } else {
            throw new Error("Unable to load menu items");
        }

    } catch (error) {
        console.error("Menu loading error:", error.message);

        if (menuGrid) {
            menuGrid.innerHTML = `
                <p>Unable to load menu. Please try again.</p>
            `;
        }
    }
}

// =========================
// DISPLAY MENU
// =========================

function displayMenu(items) {
    const menuGrid = document.getElementById("menu-grid");

    if (!menuGrid) return;

    if (items.length === 0) {
        menuGrid.innerHTML = `
            <div class="no-results">
                <h3>😕 No food items found</h3>
                <p>Try another food name or category.</p>
            </div>
        `;
        return;
    }

    menuGrid.innerHTML = items.map(item => `
        <div class="menu-card">

            <img
                src="${item.image}"
                alt="${item.name}"
                onerror="this.src='https://placehold.co/600x400/1b1b1b/ff8c42?text=FoodFlow'"
            >

            <div class="menu-card-content">

                <span class="food-type ${item.type}">
                    ${item.type === "veg" ? "Veg" : "Non-Veg"}
                </span>

                <h3>${item.name}</h3>

                <p class="menu-description">
                    ${item.description || ""}
                </p>

                <div class="menu-card-footer">

                    <span class="menu-price">
                        ₹${item.price}
                    </span>

                    <button
                        class="add-cart-btn"
                        onclick="addToCart(${item.id}, this)"
                    >
                        + Add
                    </button>

                </div>

            </div>

        </div>
    `).join("");
}

// =========================
// SEARCH & FILTER
// =========================

let selectedCategory = "all";

function filterMenu() {
    const searchInput = document.getElementById("search-input");

    const searchText = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const filteredItems = menuItems.filter(item => {
        const matchesCategory =
            selectedCategory === "all" ||
            item.category === selectedCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(searchText) ||
            String(item.description || "").toLowerCase().includes(searchText);

        return matchesCategory && matchesSearch;
    });

    displayMenu(filteredItems);
}

// =========================
// ADD TO CART
// =========================

function addToCart(itemId, button) {

    const item = menuItems.find(item =>
        String(item.id) === String(itemId)
    );

    if (!item) return;

    let cart = getCart();

    const existingItem = cart.find(cartItem =>
        String(cartItem.id) === String(itemId) &&
        String(cartItem.tableNumber || "") === String(tableNumber || "")
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...item,
            quantity: 1,
            tableNumber: tableNumber || null
        });
    }

    // Save cart
    saveCart(cart);

    // Update cart count
    updateCartCount();

    // Change Add button to Added
    if (button) {
        button.textContent = "✓ Added";
        button.style.backgroundColor = "#28a745";
        button.style.color = "#ffffff";
    }

    showCartMessage(`${item.name} added to cart!`);
}

// =========================
// CART COUNT
// =========================

function updateCartCount() {
    const cart = getCart();

    const count = cart.reduce(
        (total, item) => total + Number(item.quantity),
        0
    );

    const cartCount = document.getElementById("cart-count");

    if (cartCount) {
        cartCount.textContent = count;
    }
}

// =========================
// CART MESSAGE
// =========================

function showCartMessage(message) {

    let toast = document.getElementById("cart-toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "cart-toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2000);
}

// =========================
// EVENT LISTENERS
// =========================

// Search
const searchInput = document.getElementById("search-input");

if (searchInput) {
    searchInput.addEventListener("input", filterMenu);
}

// Category buttons
document.querySelectorAll(".category-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".category-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        filterMenu();
    });
});

// =========================
// INITIALIZE
// =========================

fetchMenu();

updateCartCount();
