
const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:"
        ? "http://localhost:5000/api"
        : "https://foodflow-mrnk.onrender.com/api";
const CART_KEY = "foodflowCart";
const DELIVERY_FEE = 30;

function getCart() {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
}

function displayPaymentSummary() {
    const cart = getCart();
    const itemsContainer = document.getElementById("payment-items");

    if (cart.length === 0) {
        itemsContainer.innerHTML = "<p>Your cart is empty.</p>";
        document.getElementById("paid-btn").disabled = true;
        document.getElementById("not-paid-btn").disabled = true;
        return;
    }

    let subtotal = 0;

    itemsContainer.innerHTML = cart.map(item => {
        const itemTotal = Number(item.price) * Number(item.quantity);
        subtotal += itemTotal;

        return `
            <div class="payment-item">
                <span>${item.name} × ${item.quantity}</span>
                <span>₹${itemTotal}</span>
            </div>
        `;
    }).join("");

    document.getElementById("payment-subtotal").textContent =
        `₹${subtotal}`;

    document.getElementById("payment-delivery").textContent =
        `₹${DELIVERY_FEE}`;

    document.getElementById("payment-total").textContent =
        `₹${subtotal + DELIVERY_FEE}`;
}

async function placeOrder(paymentStatus) {
    const cart = getCart();

    if (cart.length === 0) {
        alert("Your cart is empty.");
        return;
    }

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        alert("Please select a payment method.");
        return;
    }

    const paidButton = document.getElementById("paid-btn");
    const notPaidButton = document.getElementById("not-paid-btn");

    paidButton.disabled = true;
    notPaidButton.disabled = true;

    try {
        const tableNumber =
            cart[0].tableNumber ||
            localStorage.getItem("foodflowTableNumber") ||
            null;

        const response = await fetch(`${API_URL}/orders`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                items: cart.map(item => ({
                    name: item.name,
                    price: Number(item.price),
                    quantity: Number(item.quantity)
                })),
                tableNumber: tableNumber ? Number(tableNumber) : null,
                paymentMethod: selectedPayment.value,
                paymentStatus: paymentStatus
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Order placement failed");
        }

        localStorage.setItem(
            "foodflowLastOrder",
            JSON.stringify(result.data)
        );

        localStorage.removeItem(CART_KEY);

        alert(
            "Order confirmed successfully!\n" +
            "Order ID: " + result.data.orderId +
            "\nPayment Status: " + paymentStatus
        );

        window.location.href = "menu.html";

    } catch (error) {
        alert("Unable to place order: " + error.message);

        paidButton.disabled = false;
        notPaidButton.disabled = false;
    }
}

document.getElementById("paid-btn").addEventListener("click", () => {
    placeOrder("Paid");
});

document.getElementById("not-paid-btn").addEventListener("click", () => {
    placeOrder("Pending");
});

displayPaymentSummary();
