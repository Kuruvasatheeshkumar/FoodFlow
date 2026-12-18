/* =========================
   FOODFLOW ADMIN SIGN IN
========================= */

const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:"
        ? "http://localhost:5000/api"
        : "https://foodflow-mrnk.onrender.com/api";

const ADMIN_TOKEN_KEY = "foodflowAdminToken";
const ADMIN_EMAIL_KEY = "foodflowAdminEmail";

const loginForm = document.getElementById("admin-login-form");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");
const loginButton = document.getElementById("admin-login-btn");
const errorBox = document.getElementById("admin-login-error");
const togglePasswordButton = document.getElementById("toggle-password-btn");

function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
}

function clearError() {
    if (!errorBox) return;
    errorBox.textContent = "";
    errorBox.hidden = true;
}

function clearStoredSession() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_EMAIL_KEY);
}

// Redirect to dashboard if a valid admin session is already active
async function redirectIfAuthenticated() {
    const existingToken = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (!existingToken) return;

    try {
        const response = await fetch(`${API_URL}/admin/verify`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${existingToken}`
            }
        });

        const result = await response.json();

        if (response.ok && result.success) {
            window.location.replace("admin.html");
            return;
        }
    } catch (error) {
        // Ignore network errors during initial session check
    }

    clearStoredSession();
}

if (togglePasswordButton && passwordInput) {
    togglePasswordButton.addEventListener("click", () => {
        const isHidden = passwordInput.type === "password";
        passwordInput.type = isHidden ? "text" : "password";
        togglePasswordButton.textContent = isHidden ? "Hide" : "Show";
        togglePasswordButton.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );
    });
}

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearError();

        const email = emailInput ? emailInput.value.trim() : "";
        const password = passwordInput ? passwordInput.value : "";

        if (!email || !password) {
            showError("Invalid email or password.");
            return;
        }

        if (loginButton) {
            loginButton.disabled = true;
            loginButton.textContent = "Signing In...";
        }

        try {
            const response = await fetch(`${API_URL}/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok || !result.success || !result.token) {
                showError(
                    response.status === 401
                        ? "Invalid email or password."
                        : result.message || "Invalid email or password."
                );
                return;
            }

            sessionStorage.setItem(ADMIN_TOKEN_KEY, result.token);
            if (result.admin && result.admin.email) {
                sessionStorage.setItem(ADMIN_EMAIL_KEY, result.admin.email);
            }

            window.location.replace("admin.html");
        } catch (error) {
            console.error("Admin sign in error:", error);
            showError("Unable to reach the server. Please try again.");
        } finally {
            if (loginButton) {
                loginButton.disabled = false;
                loginButton.textContent = "Sign In";
            }
        }
    });
}

redirectIfAuthenticated();
