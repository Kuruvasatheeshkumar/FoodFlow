const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    orderId: {
        type: String,
        required: true,
        unique: true
    },

    items: [
        {
            name: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            quantity: {
                type: Number,
                required: true
            }
        }
    ],

    tableNumber: {
        type: Number,
        default: null
    },

    paymentMethod: {
        type: String,
        default: "Cash"
    },

    paymentStatus: {
        type: String,
        default: "Pending"
    },

    subtotal: {
        type: Number,
        required: true
    },

    deliveryFee: {
        type: Number,
        default: 30
    },

    total: {
        type: Number,
        required: true
    },

    status: {
        type: String,
        default: "Placed"
    },

    date: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Order", orderSchema);