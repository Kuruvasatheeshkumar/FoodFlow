
/* =========================
   FOODFLOW ADMIN DASHBOARD
========================= */

const API_URL = "https://foodflow-mrnk.onrender.com/api";

const adminOrdersContainer =
    document.getElementById("admin-orders-container");

// =========================
// UPDATE DASHBOARD STATS
// =========================

function updateAdminStats(orders) {
    const total = orders.length;

    const pending = orders.filter(order =>
        order.status === "Placed"
    ).length;

    const preparing = orders.filter(order =>
        order.status === "Preparing"
    ).length;

    const completed = orders.filter(order =>
        order.status === "Delivered"
    ).length;

    document.getElementById("total-orders").textContent = total;
    document.getElementById("pending-orders").textContent = pending;
    document.getElementById("preparing-orders").textContent = preparing;
    document.getElementById("completed-orders").textContent = completed;
}

// =========================
// LOAD ORDERS FROM MONGODB
// =========================

async function loadAdminOrders() {
    if (!adminOrdersContainer) return;

    adminOrdersContainer.innerHTML = "<p>Loading orders...</p>";

    try {
        const response = await fetch(`${API_URL}/orders`);

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load orders");
        }

        renderAdminOrders(result.data || []);

    } catch (error) {
        console.error("Admin orders error:", error);

        adminOrdersContainer.innerHTML = `
            <div class="admin-empty-orders">
                <h3> Unable to load orders</h3>
                <p>Check your backend server and try refreshing.</p>
            </div>
        `;
    }
}

// =========================
// DISPLAY ORDERS
// =========================

function renderAdminOrders(orders) {
    if (!adminOrdersContainer) return;

    updateAdminStats(orders);

    if (orders.length === 0) {
        adminOrdersContainer.innerHTML = `
            <div class="admin-empty-orders">
                <h3> No orders yet</h3>
                <p>Customer orders will appear here when they place an order.</p>
            </div>
        `;
        return;
    }

    // Newest orders first
    const sortedOrders = [...orders].sort((a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    adminOrdersContainer.innerHTML = sortedOrders.map(order => `
        <div class="admin-order-card">

            <div class="admin-order-header">
                <div>
                    <div class="admin-order-id">
                        Order #${order.orderId}
                    </div>

                    <div class="admin-order-date">
                        ${order.date || (order.createdAt
                            ? new Date(order.createdAt).toLocaleString()
                            : "Date unavailable")}
                    </div>

                    ${order.tableNumber ? `
                        <div class="admin-order-date">
                            Table ${order.tableNumber}
                        </div>
                    ` : ""}
                </div>

                <span class="admin-order-status">
                    ${order.status || "Placed"}
                </span>
            </div>

            <div class="admin-order-items">
                ${(order.items || []).map(item => `
                    <div class="admin-order-item">
                        <span>${item.name} × ${item.quantity}</span>
                        <span>₹${Number(item.price) * Number(item.quantity)}</span>
                    </div>
                `).join("")}
            </div>

            <div class="admin-order-footer">

                <div class="admin-payment-details">
                    <div class="admin-payment-method">
                         Payment Method:
                        <strong>${order.paymentMethod || "Not specified"}</strong>
                    </div>

                    <div class="admin-payment-status">
                         Payment Status:
                        <strong>${order.paymentStatus || "Pending"}</strong>
                    </div>
                </div>

                <span class="admin-order-total-label">
                    Order Total
                </span>

                <span class="admin-order-total">
                    ₹${order.total}
                </span>
            </div>

            <div class="admin-status-control">
                <label for="status-${order._id}">
                    Update Status:
                </label>

                <select
                    id="status-${order._id}"
                    class="admin-status-select"
                    onchange="updateOrderStatus('${order._id}', this.value)"
                >
                    <option value="Preparing"
                        ${order.status === "Preparing" ? "selected" : ""}>
                        Preparing
                    </option>

                    <option value="Delivered"
                        ${order.status === "Delivered" ? "selected" : ""}>
                        Delivered
                    </option>
                </select>
            </div>

        </div>
    `).join("");
}

// =========================
// UPDATE ORDER STATUS
// =========================

async function updateOrderStatus(orderId, newStatus) {
    if (!["Preparing", "Delivered"].includes(newStatus)) {
        alert("Invalid order status.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/orders/${orderId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Status update failed");
        }

        alert(`Order updated to ${newStatus}`);

        // Reload latest orders from MongoDB
        loadAdminOrders();

    } catch (error) {
        console.error("Status update error:", error);
        alert("Unable to update order status: " + error.message);

        loadAdminOrders();
    }
}

// =========================
// REFRESH BUTTON
// =========================

const refreshOrdersButton =
    document.getElementById("refresh-orders-btn");

if (refreshOrdersButton) {
    refreshOrdersButton.addEventListener("click", loadAdminOrders);
}

// =========================
// INITIALIZE DASHBOARD
// =========================
console.log("Admin JS loaded");

console.log(
    "Refresh button:",
    document.getElementById("refresh-orders-btn")
);

console.log(
    "Orders container:",
    document.getElementById("admin-orders-container")
);
loadAdminOrders();

