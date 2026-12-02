
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const Order = require("./models/Order");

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
        name: "Veg Burger",
        category: "starters",
        price: 149,
        type: "veg",
        image: "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=700&q=80",
        description: "Delicious vegetable patty with fresh lettuce and sauce."
    },
    {
        id: 2,
        name: "Chicken Burger",
        category: "starters",
        price: 199,
        type: "non-veg",
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80",
        description: "Juicy chicken burger with cheese and special sauce."
    },
    {
        id: 3,
        name: "French Fries",
        category: "starters",
        price: 99,
        type: "veg",
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80",
        description: "Crispy golden fries seasoned with delicious spices."
    },
    {
        id: 4,
        name: "Paneer Tikka",
        category: "starters",
        price: 189,
        type: "veg",
        image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=700&q=80",
        description: "Grilled paneer with Indian spices and vegetables."
    },
    {
        id: 5,
        name: "Chicken Biryani",
        category: "main",
        price: 249,
        type: "non-veg",
        image: "https://ministryofcurry.com/wp-content/uploads/2024/06/chicken-biryani-5.jpg",
        description: "Aromatic basmati rice with flavorful chicken and spices."
    },
    {
        id: 6,
        name: "Veg Biryani",
        category: "main",
        price: 199,
        type: "veg",
        image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80",
        description: "Fragrant rice cooked with fresh vegetables and spices."
    },
    {
        id: 7,
        name: "Pizza",
        category: "main",
        price: 299,
        type: "veg",
        image: "https://media.istockphoto.com/id/1442417585/photo/person-getting-a-piece-of-cheesy-pepperoni-pizza.jpg?s=612x612&w=0&k=20&c=k60TjxKIOIxJpd4F4yLMVjsniB4W1BpEV4Mi_nb4uJU=",
        description: "Classic pizza with cheese, vegetables and herbs."
    },
    {
        id: 8,
        name: "Chocolate Cake",
        category: "desserts",
        price: 129,
        type: "veg",
        image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=700&q=80",
        description: "Rich chocolate cake for a sweet ending."
    },
    {
        id: 9,
        name: "Ice Cream",
        category: "desserts",
        price: 99,
        type: "veg",
        image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=700&q=80",
        description: "Creamy and delicious ice cream."
    },
    {
        id: 10,
        name: "Fresh Lime Juice",
        category: "drinks",
        price: 79,
        type: "veg",
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRl0k0h-NZki4gsdVbjmvcntIYV1Hr1NlNzyv3-Si6QzA&s",
        description: "Refreshing lime juice made with fresh lemons."
    }
];

// =========================
// HOME ROUTE
// =========================

app.get("/", (req, res) => {
    res.send("FoodFlow Backend is running!");
});

// =========================
// GET MENU API
// =========================

app.get("/api/menu", (req, res) => {
    res.status(200).json({
        success: true,
        count: menuItems.length,
        data: menuItems
    });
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
// GET ALL ORDERS API
// =========================

app.get("/api/orders", async (req, res) => {
    try {
        const orders = await Order.find().sort({ date: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            data: orders
        });

    } catch (error) {
        console.error("Fetch orders error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch orders"
        });
    }
});

// =========================
// UPDATE ORDER STATUS API
// =========================

app.put("/api/orders/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        // Validate status
        const allowedStatuses = [
            "Placed",
            "Delivering",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status",
                allowedStatuses
            });
        }

        // Validate MongoDB ID
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        // Update order in MongoDB
        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            { status: status },
            { new: true, runValidators: true }
        );

        // Order not found
        if (!updatedOrder) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: updatedOrder
        });

    } catch (error) {
        console.error("Update order error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update order status"
        });
    }
});

// =========================
// DELETE ORDER API
// =========================

app.delete("/api/orders/:id", async (req, res) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id);

        if (!deletedOrder) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Order deleted successfully",
            data: deletedOrder
        });

    } catch (error) {
        console.error("Delete order error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete order"
        });
    }
});

// =========================
// START SERVER
// =========================

const PORT = 5000;

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(`FoodFlow server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
    }
}

startServer();
