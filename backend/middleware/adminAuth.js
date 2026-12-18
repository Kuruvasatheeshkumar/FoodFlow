const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const AdminSession = require("../models/AdminSession");

const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const TOKEN_TTL_JWT = "2h";

// Generate an ephemeral fallback secret once per process if JWT_SECRET is unset
let ephemeralSecret = null;

function getJwtSecret() {
    if (process.env.JWT_SECRET) {
        return process.env.JWT_SECRET;
    }

    if (!ephemeralSecret) {
        console.warn(
            "Warning: JWT_SECRET is not set in environment; using an ephemeral runtime secret."
        );
        ephemeralSecret = crypto.randomBytes(48).toString("hex");
    }

    return ephemeralSecret;
}

/**
 * Seed the initial administrator record into MongoDB using hashed credentials
 * from environment variables if it does not already exist.
 */
async function seedInitialAdmin() {
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || "";

    if (!adminEmail || !adminPasswordHash) {
        console.warn(
            "Warning: ADMIN_EMAIL or ADMIN_PASSWORD_HASH not set; skipping initial admin seed."
        );
        return;
    }

    await Admin.findOneAndUpdate(
        { email: adminEmail },
        {
            $setOnInsert: {
                email: adminEmail,
                passwordHash: adminPasswordHash,
                role: "admin"
            }
        },
        { upsert: true }
    );
}

/**
 * Extract the bearer token from the Authorization header or cookie fallback.
 */
function extractToken(req) {
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }

    const cookieHeader = req.headers.cookie || "";
    if (cookieHeader) {
        const match = cookieHeader
            .split(";")
            .map(part => part.trim())
            .find(part => part.startsWith("foodflow_admin_token="));
        if (match) {
            return decodeURIComponent(match.split("=")[1] || "");
        }
    }

    return null;
}

/**
 * Express middleware that requires a valid, active admin JWT and MongoDB session.
 */
async function requireAdminAuth(req, res, next) {
    try {
        const token = extractToken(req);

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized. Please sign in."
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, getJwtSecret());
        } catch (err) {
            return res.status(401).json({
                success: false,
                message: "Session expired or invalid. Please sign in."
            });
        }

        if (!decoded || decoded.role !== "admin" || !decoded.jti || !decoded.sub) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized. Please sign in."
            });
        }

        const activeSession = await AdminSession.findOne({
            jti: decoded.jti,
            adminId: decoded.sub,
            expiresAt: { $gt: new Date() }
        });

        if (!activeSession) {
            return res.status(401).json({
                success: false,
                message: "Session expired or logged out. Please sign in."
            });
        }

        req.admin = {
            id: decoded.sub,
            email: decoded.email,
            role: decoded.role,
            jti: decoded.jti
        };

        return next();
    } catch (error) {
        console.error("Admin auth middleware error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Authentication verification failed."
        });
    }
}

module.exports = {
    TOKEN_TTL_MS,
    TOKEN_TTL_JWT,
    getJwtSecret,
    seedInitialAdmin,
    extractToken,
    requireAdminAuth
};
