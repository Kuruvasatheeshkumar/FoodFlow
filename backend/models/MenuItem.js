const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    type: {
        type: String,
        default: "non-veg",
        enum: ["veg", "non-veg"]
    },
    image: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ""
    }
});

module.exports =
    mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema);
