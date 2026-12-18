
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Order = require("./models/Order");
const Admin = require("./models/Admin");
const AdminSession = require("./models/AdminSession");
const MenuItem = require("./models/MenuItem");
const {
    TOKEN_TTL_MS,
    TOKEN_TTL_JWT,
    getJwtSecret,
    seedInitialAdmin,
    extractToken,
    requireAdminAuth
} = require("./middleware/adminAuth");

const app = express();

// =========================
// ORDER COUNTER MODEL
// =========================

const orderCounterSchema = new mongoose.Schema({
    _id: String,
    sequence: {
        type: Number,
        default: 0
    }
}, {
    collection: "ordercounters"
});

const OrderCounter =
    mongoose.models.OrderCounter ||
    mongoose.model("OrderCounter", orderCounterSchema);

// =========================
// MIDDLEWARE
// =========================

app.use(cors());
app.use(express.json());

// =========================
// FOOD MENU DATA
// =========================

const menuItems = [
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

async function syncMenuItems() {
    const validIds = menuItems.map(item => item.id);
    await MenuItem.deleteMany({ id: { $nin: validIds } });

    await MenuItem.bulkWrite(
        menuItems.map(item => ({
            updateOne: {
                filter: { id: item.id },
                update: {
                    $set: {
                        name: item.name,
                        category: item.category,
                        type: item.type,
                        image: item.image,
                        description: item.description
                    },
                    $setOnInsert: {
                        price: item.price
                    }
                },
                upsert: true
            }
        }))
    );

    // Ensure initial prices match the updated menu specification
    for (const item of menuItems) {
        await MenuItem.updateOne(
            { id: item.id, price: { $exists: false } },
            { $set: { price: item.price } }
        );
    }
}

// =========================
// HOME ROUTE
// =========================

app.get("/", (req, res) => {
    res.send("FoodFlow Backend is running!");
});

// =========================
// GET MENU API
// =========================

app.get("/api/menu", async (req, res) => {
    try {
        const dbItems = await MenuItem.find().sort({ id: 1 }).lean();
        const data = dbItems.length > 0 ? dbItems : menuItems;

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });
    } catch (error) {
        console.error("Fetch menu error:", error.message);
        res.status(200).json({
            success: true,
            count: menuItems.length,
            data: menuItems
        });
    }
});


// =========================
// CREATE ORDER API
// =========================

app.post("/api/orders", async (req, res) => {
    try {
        const {
            items,
            tableNumber,
            paymentMethod,
            paymentStatus
        } = req.body;

        // Validate table number
        const table = Number(tableNumber);

        if (!Number.isInteger(table) || table < 1) {
            return res.status(400).json({
                success: false,
                message: "Valid table number is required"
            });
        }

        // Validate order items
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Order items are required"
            });
        }

        // Validate each item
        for (const item of items) {
            if (
                !item.name ||
                !Number.isFinite(Number(item.price)) ||
                Number(item.price) < 0 ||
                !Number.isInteger(Number(item.quantity)) ||
                Number(item.quantity) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order item details"
                });
            }
        }

        // Generate unique sequential order ID per table
        const counter = await OrderCounter.findOneAndUpdate(
            { _id: `TABLE_${table}` },
            { $inc: { sequence: 1 } },
            {
                new: true,
                upsert: true,
                setDefaultsOnInsert: true
            }
        );

        const orderId =
            `ST063TABLE${table}-${String(counter.sequence).padStart(3, "0")}`;

        // Calculate subtotal
        const subtotal = items.reduce((sum, item) => {
            return sum +
                (Number(item.price) * Number(item.quantity));
        }, 0);

        const deliveryFee = 30;
        const total = subtotal + deliveryFee;

        // Validate payment status
        const finalPaymentStatus =
            paymentStatus === "Paid" ? "Paid" : "Pending";

        // Create new order
        const newOrder = new Order({
            orderId,
            items,
            tableNumber: table,
            paymentMethod: paymentMethod || "Cash",
            paymentStatus: finalPaymentStatus,
            subtotal,
            deliveryFee,
            total,
            status: "Placed"
        });

        // Save order to MongoDB
        const savedOrder = await newOrder.save();

        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            data: savedOrder
        });

    } catch (error) {
        console.error("Order creation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to place order"
        });
    }
});


// =========================
// ADMIN AUTHENTICATION APIs
// =========================

app.post("/api/admin/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const admin = await Admin.findOne({ email: normalizedEmail });

        const isPasswordValid = admin
            ? await bcrypt.compare(password, admin.passwordHash)
            : false;

        if (!admin || !isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const jti = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

        await AdminSession.create({
            jti,
            adminId: admin._id,
            expiresAt
        });

        const token = jwt.sign(
            {
                sub: admin._id.toString(),
                email: admin.email,
                role: admin.role,
                jti
            },
            getJwtSecret(),
            { expiresIn: TOKEN_TTL_JWT }
        );

        return res.status(200).json({
            success: true,
            message: "Sign in successful",
            token,
            admin: {
                email: admin.email,
                role: admin.role
            }
        });
    } catch (error) {
        console.error("Admin login error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to complete sign in."
        });
    }
});

app.get("/api/admin/verify", requireAdminAuth, (req, res) => {
    res.status(200).json({
        success: true,
        admin: {
            email: req.admin.email,
            role: req.admin.role
        }
    });
});

app.post("/api/admin/logout", async (req, res) => {
    try {
        const token = extractToken(req);

        if (token) {
            try {
                const decoded = jwt.verify(token, getJwtSecret());
                if (decoded && decoded.jti) {
                    await AdminSession.deleteOne({ jti: decoded.jti });
                }
            } catch (err) {
                // Ignore invalid/expired token on logout
            }
        }

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        console.error("Admin logout error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to log out."
        });
    }
});

// =========================
// ADMIN MENU MANAGEMENT APIs
// =========================

app.get("/api/admin/menu", requireAdminAuth, async (req, res) => {
    try {
        const items = await MenuItem.find().sort({ id: 1 }).lean();

        res.status(200).json({
            success: true,
            count: items.length,
            data: items
        });
    } catch (error) {
        console.error("Admin fetch menu error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menu items"
        });
    }
});

app.put("/api/admin/menu/:id", requireAdminAuth, async (req, res) => {
    try {
        const itemId = Number(req.params.id);
        const { price, description } = req.body || {};

        if (!Number.isInteger(itemId) || itemId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid menu item ID"
            });
        }

        const updates = {};

        if (price !== undefined) {
            const numericPrice = Number(price);
            if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Price must be a positive number"
                });
            }
            updates.price = numericPrice;
        }

        if (description !== undefined) {
            updates.description = String(description).trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const updatedItem = await MenuItem.findOneAndUpdate(
            { id: itemId },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!updatedItem) {
            return res.status(404).json({
                success: false,
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Menu item updated successfully",
            data: updatedItem
        });
    } catch (error) {
        console.error("Admin update menu error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to update menu item"
        });
    }
});

// =========================
// START SERVER
// =========================

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully!");

        await seedInitialAdmin();
        console.log("Admin authentication initialized.");

        await syncMenuItems();
        console.log("Menu items synchronized.");

        app.listen(PORT, () => {
            console.log(`FoodFlow server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
    }
}

startServer();
