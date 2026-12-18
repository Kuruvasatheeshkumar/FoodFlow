const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true
    },
    role: {
        type: String,
        default: "admin",
        enum: ["admin"]
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports =
    mongoose.models.Admin || mongoose.model("Admin", adminSchema);
