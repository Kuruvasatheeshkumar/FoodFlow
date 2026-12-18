const mongoose = require("mongoose");

const adminSessionSchema = new mongoose.Schema({
    jti: {
        type: String,
        required: true,
        unique: true
    },
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin",
        required: true
    },
    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 0 }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports =
    mongoose.models.AdminSession ||
    mongoose.model("AdminSession", adminSessionSchema);
