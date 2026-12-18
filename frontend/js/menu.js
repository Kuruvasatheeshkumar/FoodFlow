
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

const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:"
        ? "http://localhost:5000/api"
        : "https://foodflow-mrnk.onrender.com/api";

const FALLBACK_MENU_ITEMS = [
    {
        id: 1,
        name: "Korean Fried Chicken",
        category: "chicken",
        price: 169,
        type: "non-veg",
        image: "assets/images/menu/korean-fried-chicken.jpg",
        description: "Crispy double-fried chicken glazed in sweet and spicy gochujang sauce with sesame."
    },
    {
        id: 2,
        name: "Chicken Lollipop",
        category: "starters",
        price: 159,
        type: "non-veg",
        image: "assets/images/menu/chicken-lollipop.jpg",
        description: "Crispy frenched chicken drumettes tossed in a tangy chili-garlic glaze."
    },
    {
        id: 3,
        name: "Hot & Spicy",
        category: "chicken",
        price: 129,
        type: "non-veg",
        image: "assets/images/menu/hot-and-spicy.jpg",
        description: "Fiery spiced crispy fried chicken packed with bold chili heat and crunch."
    },
    {
        id: 4,
        name: "Chicken Nuggets",
        category: "starters",
        price: 109,
        type: "non-veg",
        image: "assets/images/menu/chicken-nuggets.jpg",
        description: "Golden-brown crunchy bite-sized chicken nuggets served hot with dip."
    },
    {
        id: 5,
        name: "Peri Peri",
        category: "chicken",
        price: 139,
        type: "non-veg",
        image: "assets/images/menu/peri-peri.jpg",
        description: "Crispy tender chicken dusted with smoky, zesty peri peri seasoning."
    },
    {
        id: 6,
        name: "Hot & Spicy Combo",
        category: "combos",
        price: 219,
        type: "non-veg",
        image: "assets/images/menu/hot-and-spicy-combo.jpg",
        description: "Hot & Spicy crispy chicken paired with golden fries and signature dip."
    },
    {
        id: 7,
        name: "Peri Peri Combo",
        category: "combos",
        price: 229,
        type: "non-veg",
        image: "assets/images/menu/peri-peri-combo.jpg",
        description: "Peri Peri spiced chicken served with seasoned fries, garlic dip, and a chilled drink."
    },
    {
        id: 8,
        name: "Korean Chicken Combo",
        category: "combos",
        price: 249,
        type: "non-veg",
        image: "assets/images/menu/korean-chicken-combo.jpg",
        description: "Gochujang-glazed Korean Fried Chicken with crispy fries, pickled radish, and a cold drink."
    }
];

let menuItems = [];

function deduplicateMenuItems(items) {
    const seenIds = new Set();
    const seenNames = new Set();

    return items.filter(item => {
        const keyId = String(item.id);
        const keyName = String(item.name || "").trim().toLowerCase();
        if (seenIds.has(keyId) || seenNames.has(keyName)) {
            return false;
        }
        seenIds.add(keyId);
        seenNames.add(keyName);
        return true;
    });
}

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

        const response = await fetch(`${API_URL}/menu`);

        if (!response.ok) {
            throw new Error("Failed to fetch menu");
        }

        const result = await response.json();

        if (result.success && Array.isArray(result.data) && result.data.length > 0) {
            menuItems = deduplicateMenuItems(result.data);
            console.log("Menu loaded from backend:", menuItems);
            filterMenu();
        } else {
            throw new Error("Unable to load menu items");
        }

    } catch (error) {
        console.error("Menu loading error:", error.message);
        menuItems = deduplicateMenuItems(FALLBACK_MENU_ITEMS);
        filterMenu();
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
                        Add to Cart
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

    // Change button text temporarily to give instant feedback
    if (button) {
        button.textContent = "✓ Added";
        button.classList.add("added");
        setTimeout(() => {
            button.textContent = "Add to Cart";
            button.classList.remove("added");
        }, 1200);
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
