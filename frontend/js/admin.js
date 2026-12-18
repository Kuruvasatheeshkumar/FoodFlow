
/* =========================
   FOODFLOW ADMIN DASHBOARD
========================= */

const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:"
        ? "http://localhost:5000/api"
        : "https://foodflow-mrnk.onrender.com/api";

const ADMIN_TOKEN_KEY = "foodflowAdminToken";
const ADMIN_EMAIL_KEY = "foodflowAdminEmail";

const adminMenuContainer =
    document.getElementById("admin-menu-container");
const adminLogoutButton =
    document.getElementById("admin-logout-btn");
const adminSessionEmail =
    document.getElementById("admin-session-email");

// =========================
// AUTHENTICATION HELPERS
// =========================

function getAdminToken() {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

function clearAdminSession() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_EMAIL_KEY);
}

function redirectToSignIn() {
    clearAdminSession();
    window.location.replace("admin-login.html");
}

function getAuthHeaders(extraHeaders = {}) {
    const token = getAdminToken();
    return {
        ...extraHeaders,
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
}

async function verifyAdminSession() {
    const token = getAdminToken();
    if (!token) {
        redirectToSignIn();
        return false;
    }

    try {
        const response = await fetch(`${API_URL}/admin/verify`, {
            method: "GET",
            headers: getAuthHeaders()
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            redirectToSignIn();
            return false;
        }

        if (adminSessionEmail && result.admin && result.admin.email) {
            adminSessionEmail.textContent = result.admin.email;
        }

        document.documentElement.classList.remove("admin-auth-checking");
        return true;
    } catch (error) {
        console.error("Admin session verification error:", error);
        redirectToSignIn();
        return false;
    }
}

async function logoutAdmin() {
    if (adminLogoutButton) {
        adminLogoutButton.disabled = true;
        adminLogoutButton.textContent = "Logging out...";
    }

    try {
        const token = getAdminToken();
        if (token) {
            await fetch(`${API_URL}/admin/logout`, {
                method: "POST",
                headers: getAuthHeaders()
            });
        }
    } catch (error) {
        console.error("Logout request error:", error);
    } finally {
        redirectToSignIn();
    }
}

// =========================
// UPDATE DASHBOARD STATS
// =========================

function updateAdminStats(items) {
    const total = items.length;
    const starters = items.filter(item => item.category === "starters").length;
    const chicken = items.filter(item => item.category === "chicken").length;
    const combos = items.filter(item => item.category === "combos").length;

    const totalEl = document.getElementById("total-menu-items");
    const startersEl = document.getElementById("starter-items");
    const chickenEl = document.getElementById("chicken-items");
    const combosEl = document.getElementById("combo-items");

    if (totalEl) totalEl.textContent = total;
    if (startersEl) startersEl.textContent = starters;
    if (chickenEl) chickenEl.textContent = chicken;
    if (combosEl) combosEl.textContent = combos;
}

function formatCategoryLabel(category) {
    const labels = {
        starters: "Starters",
        chicken: "Chicken Specials",
        combos: "Combos"
    };
    return labels[category] || category;
}

// =========================
// LOAD MENU FROM MONGODB
// =========================

async function loadAdminMenu() {
    if (!adminMenuContainer) return;

    adminMenuContainer.innerHTML = "<p>Loading menu items...</p>";

    try {
        const response = await fetch(`${API_URL}/admin/menu`, {
            headers: getAuthHeaders()
        });

        if (response.status === 401) {
            redirectToSignIn();
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load menu items");
        }

        renderAdminMenu(result.data || []);

    } catch (error) {
        console.error("Admin menu error:", error);

        adminMenuContainer.innerHTML = `
            <div class="admin-empty-orders">
                <h3>Unable to load menu</h3>
                <p>Check your backend server and try refreshing.</p>
            </div>
        `;
    }
}

// =========================
// DISPLAY MENU ITEMS
// =========================

function renderAdminMenu(items) {
    if (!adminMenuContainer) return;

    updateAdminStats(items);

    if (items.length === 0) {
        adminMenuContainer.innerHTML = `
            <div class="admin-empty-orders">
                <h3>No menu items found</h3>
                <p>Add items in the backend to see them here.</p>
            </div>
        `;
        return;
    }

    adminMenuContainer.innerHTML = items.map(item => `
        <div class="admin-menu-card">
            <img
                src="${item.image}"
                alt="${item.name}"
                class="admin-menu-image"
                onerror="this.src='https://placehold.co/600x400/1b1b1b/ff8c42?text=FoodFlow'"
            >

            <div class="admin-menu-body">
                <div class="admin-menu-top">
                    <span class="admin-order-status">${formatCategoryLabel(item.category)}</span>
                    <span class="admin-menu-price">₹${item.price}</span>
                </div>

                <h3 class="admin-menu-title">${item.name}</h3>
                <p class="admin-menu-desc">${item.description || ""}</p>

                <div class="admin-price-control">
                    <label for="price-${item.id}">Price (₹):</label>
                    <input
                        type="number"
                        id="price-${item.id}"
                        class="admin-price-input"
                        value="${item.price}"
                        min="1"
                    >
                    <button
                        type="button"
                        class="admin-save-price-btn"
                        onclick="updateMenuPrice(${item.id})"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    `).join("");
}

// =========================
// UPDATE MENU ITEM PRICE
// =========================

async function updateMenuPrice(itemId) {
    const input = document.getElementById(`price-${itemId}`);
    if (!input) return;

    const newPrice = Number(input.value);
    if (!Number.isFinite(newPrice) || newPrice <= 0) {
        alert("Please enter a valid positive price.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/menu/${itemId}`, {
            method: "PUT",
            headers: getAuthHeaders({
                "Content-Type": "application/json"
            }),
            body: JSON.stringify({ price: newPrice })
        });

        if (response.status === 401) {
            redirectToSignIn();
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to update price");
        }

        alert(`${result.data.name} price updated to ₹${result.data.price}`);
        loadAdminMenu();
    } catch (error) {
        console.error("Update menu price error:", error);
        alert("Unable to update price: " + error.message);
    }
}

// =========================
// LOGOUT & REFRESH BUTTONS
// =========================

if (adminLogoutButton) {
    adminLogoutButton.addEventListener("click", logoutAdmin);
}

const refreshMenuButton =
    document.getElementById("refresh-menu-btn");

if (refreshMenuButton) {
    refreshMenuButton.addEventListener("click", loadAdminMenu);
}

// Re-check auth if restored from browser back-forward cache
window.addEventListener("pageshow", (event) => {
    if (event.persisted && !getAdminToken()) {
        redirectToSignIn();
    }
});

// =========================
// INITIALIZE DASHBOARD
// =========================

async function initAdminDashboard() {
    const isAuthenticated = await verifyAdminSession();
    if (!isAuthenticated) return;

    loadAdminMenu();
}

initAdminDashboard();
