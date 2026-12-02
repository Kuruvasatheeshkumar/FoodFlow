
function generateQR() {
    const tableNumber = document.getElementById("tableNumber").value;
    const qrResult = document.getElementById("qr-result");

    if (!tableNumber || tableNumber < 1) {
        alert("Please enter a valid table number.");
        return;
    }

    // Build table-specific menu URL
    const menuURL = `${window.location.origin}${window.location.pathname.replace("qr-generator.html", "menu.html")}?table=${tableNumber}`;

    // Clear previous QR code
    qrResult.innerHTML = "";

    // Display table label
    const label = document.createElement("h2");
    label.className = "qr-table-label";
    label.textContent = `Table ${tableNumber}`;
    qrResult.appendChild(label);

    // Generate QR code
    new QRCode(qrResult, {
        text: menuURL,
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    // Display URL
    const link = document.createElement("p");
    link.textContent = menuURL;
    link.style.color = "#aaa";
    link.style.marginTop = "15px";

    qrResult.appendChild(link);
}

function generateAllQR() {
    const totalTables = document.getElementById("totalTables").value;
    const container = document.getElementById("all-qr-results");

    if (!totalTables || totalTables < 1) {
        alert("Please enter a valid number of tables.");
        return;
    }

    container.innerHTML = "";

    for (let table = 1; table <= totalTables; table++) {
        const tableCard = document.createElement("div");

        tableCard.style.cssText = `
            background: #1c1c1c;
            padding: 20px;
            margin: 20px;
            border-radius: 12px;
            display: inline-block;
            text-align: center;
            border: 1px solid #333;
        `;

        const title = document.createElement("h3");
        title.textContent = `Table ${table}`;
        title.style.color = "#ff8c42";

        const qrDiv = document.createElement("div");

        const menuURL =
            `${window.location.origin}${window.location.pathname.replace("qr-generator.html", "menu.html")}?table=${table}`;

        new QRCode(qrDiv, {
            text: menuURL,
            width: 180,
            height: 180,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });

        tableCard.appendChild(title);
        tableCard.appendChild(qrDiv);
        container.appendChild(tableCard);
    }
}

// PRINT ALL QR CODES
function printAllQR() {
    const container = document.getElementById("all-qr-results");

    if (!container || container.children.length === 0) {
        alert("Please generate QR codes first.");
        return;
    }

    window.print();
}


// DOWNLOAD ALL QR CODES
function downloadAllQR() {
    const container = document.getElementById("all-qr-results");

    if (!container || container.children.length === 0) {
        alert("Please generate QR codes first.");
        return;
    }

    const cards = container.children;

    for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const tableNumber = i + 1;

        // Find QR image or canvas
        const qrImage = card.querySelector("img");
        const qrCanvas = card.querySelector("canvas");

        let imageURL = "";

        if (qrImage && qrImage.src) {
            imageURL = qrImage.src;
        } else if (qrCanvas) {
            imageURL = qrCanvas.toDataURL("image/png");
        }

        if (!imageURL) {
            alert(`QR code for Table ${tableNumber} is unavailable.`);
            continue;
        }

        // Create download link
        const link = document.createElement("a");

        link.href = imageURL;
        link.download = `FoodFlow_Table_${tableNumber}_QR.png`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}