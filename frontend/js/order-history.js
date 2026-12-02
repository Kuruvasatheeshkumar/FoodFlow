
/* =========================
   FOODFLOW ORDER HISTORY
========================= */
const API_URL = "https://foodflow-mrnk.onrender.com/api";
const orderHistoryContainer = document.getElementById("order-history");

// =========================
// SAFE HTML
// =========================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[char];
    });
}

// =========================
// EMPTY HISTORY
// =========================

function showEmptyHistory() {
    orderHistoryContainer.innerHTML = `
        <div class="empty-history">
            <h2>🛒 No orders yet</h2>
            <p>Your placed orders will appear here.</p>
            <a href="menu.html">Explore Menu</a>
        </div>
    `;
}

// =========================
// DISPLAY ORDERS
// =========================

function renderOrderHistory(orders) {

    if (!orders || orders.length === 0) {
        showEmptyHistory();
        return;
    }

    const sortedOrders = [...orders].reverse();

    orderHistoryContainer.innerHTML = sortedOrders.map(order => {

        const items = Array.isArray(order.items) ? order.items : [];

        const total = Number(order.total) || 0;

        return `
            <div class="history-card order-card">

                <div class="history-card-header">
                    <div>
                        <div class="history-order-id">
                            Order #${escapeHTML(order.orderId)}
                        </div>

                        <div class="history-date">
                            ${escapeHTML(
                                order.createdAt
                                    ? new Date(order.createdAt).toLocaleString()
                                    : order.date || "Date unavailable"
                            )}
                        </div>

                        <div class="history-date">
                            🪑 Table ${escapeHTML(order.tableNumber ?? "N/A")}
                        </div>
                    </div>

                    <span class="history-status">
                        ${escapeHTML(order.status || "Placed")}
                    </span>
                </div>

                <div class="history-payment">
                    💳 ${escapeHTML(order.paymentMethod || "Not specified")}
                    <br>
                    Payment Status:
                    ${escapeHTML(order.paymentStatus || "Pending")}
                </div>

                <div class="history-items">
                    ${items.map(item => `
                        <div class="history-food-item">
                            <span class="history-food-name">
                                ${escapeHTML(item.name)}
                                × ${Number(item.quantity) || 0}
                            </span>

                            <span>
                                ₹${(Number(item.price) || 0) *
                                    (Number(item.quantity) || 0)}
                            </span>
                        </div>
                    `).join("")}
                </div>

                <div class="history-card-footer">
                    <span class="history-total-label">
                        Order Total
                    </span>

                    <span class="history-total">
                        ₹${total}
                    </span>
                </div>

            </div>
        `;
    }).join("");
}

// =========================
// FETCH ORDERS FROM MONGODB
// =========================

async function loadOrderHistory() {

    if (!orderHistoryContainer) {
        console.error("Order history container not found.");
        return;
    }

    orderHistoryContainer.innerHTML =
        "<p>Loading your orders...</p>";

    try {
        const response = await fetch(`${API_URL}/orders`);

        if (!response.ok) {
            throw new Error("Unable to fetch orders from backend.");
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Invalid order data received.");
        }

        console.log("Orders loaded from MongoDB:", result.data);

        renderOrderHistory(result.data);

    } catch (error) {
        console.error("Order history error:", error);

        orderHistoryContainer.innerHTML = `
            <div class="empty-history">
                <h2>⚠️ Unable to load orders</h2>
                <p>Check your backend server and refresh the page.</p>
            </div>
        `;
    }
}

// =========================
// INITIALIZE
// =========================

loadOrderHistory();
