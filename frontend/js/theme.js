
document.addEventListener("DOMContentLoaded", function () {

    const themeButton = document.getElementById("theme-toggle");

    // Load saved theme
    let currentTheme = localStorage.getItem("foodflowTheme") || "dark";

    function applyTheme(theme) {
        document.body.classList.toggle(
            "light-mode",
            theme === "light"
        );

        if (themeButton) {
            themeButton.textContent =
                theme === "light"
                    ? "🌙 Dark Mode"
                    : "☀️ Light Mode";
        }

        localStorage.setItem("foodflowTheme", theme);
    }

    // Apply theme on page load
    applyTheme(currentTheme);

    // Button click
    if (themeButton) {
        themeButton.addEventListener("click", function () {

            currentTheme =
                document.body.classList.contains("light-mode")
                    ? "dark"
                    : "light";

            applyTheme(currentTheme);

            console.log("FoodFlow theme changed:", currentTheme);
        });
    }

});
