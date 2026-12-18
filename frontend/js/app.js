// FoodFlow Backend API URL
const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:"
        ? "http://localhost:5000/api"
        : "https://foodflow-mrnk.onrender.com/api";

// Check backend connection
async function testBackendConnection() {
    try {
        const response = await fetch(`${API_URL}/menu`);
        const data = await response.json();

        if (data.success) {
            console.log("Backend connected successfully!");
            console.log("Menu items:", data.data);
        }
    } catch (error) {
        console.error("Backend connection failed:", error);
    }
}

// Run connection test
testBackendConnection();