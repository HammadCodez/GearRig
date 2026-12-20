// import express from "express";
// import bcrypt from "bcryptjs";
// import User from "../models/User.js";

// const router = express.Router()

// router.post("/login", async (req, res) => {
//     try {
//         const email =
//         typeof req.body?.email === "string"
//             ? req.body.email.trim().toLowerCase() : "";
        
//         const password = typeof req.body?.password === "string" ? req.body.password : "";

//         if (!email || !password) {
//             return res.status(400).json({
//                 ok: false,
//                 error: "Email and password are required",
//             });
//         }

//         const user = await User.findOne({ email })
//         .select("_id user_id email password_hash role")
//         .lean();

//         const storedHash = user?.password_hash ?? "";
//         const isValidPassword = Boolean(user) && typeof storedHash === "string" 
//             && storedHash.length > 0 && (await bcrypt.compare(password, storedHash));

//         if (!isValidPassword) {
//             return res.status(401).json({
//                 ok: false,
//                 error: "Invalid email or password",
//             });
//         }

//         const resolvedUserId = user.user_id ?? user._id.toString();

//         req.session.regenerate((err) => {
//             if (err) {
//                 console.error("Session regenerate error:", err);
//                 return res.status(500).json({
//                     ok: false,
//                     error: "Authentication failed",
//                 });
//             }

//             req.session.userId = resolvedUserId;
//             req.session.userEmail = user.email;
//             if (user.role) {
//                 req.session.role = user.role;
//             }

//             req.session.save((saveErr) => {
//                 if (saveErr) {
//                     console.error("Session save error:", saveErr);
//                     return res.status(500).json({
//                         ok: false,
//                         error: "Authentication failed",
//                     });
//                 }

//                 console.log( "Login session:", req.session, "Raw Cookie header:", req.headers.cookie );
//                 return res.status(200).json({
//                     ok: true,
//                     authorized: true,
//                     user: {
//                         user_id: resolvedUserId,
//                         email: user.email,
//                         ...(user.role ? { role: user.role } : {}),
//                     },
//                 });
//             });    
//         });
//     } catch (err) {
//         console.error("GearRig login error:", err);
//         return res.status(500).json({
//             ok: false,
//             error: "Authentication failed",
//         });
//     }
// });

// export default router;

import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const router = express.Router();

function normalizeRole(role) {
    return typeof role === "string" ? role.trim().toLowerCase() : "";
}

router.post("/login", async (req, res) => {
    try {
        const email =
            typeof req.body?.email === "string"
                ? req.body.email.trim().toLowerCase()
                : "";
            const password = typeof req.body?.password === "string" ? req.body.password : "";

        if (!email || !password) {
            return res.status(400).json({
                ok: false,
                error: "Email and password are required",
            });
        }

        const user = await User.findOne({ email })
            .select("_id user_id email password_hash role")
            .lean();

        const storedHash = user?.password_hash ?? "";
        const isValidPassword =
            Boolean(user) &&
            typeof storedHash === "string" &&
            storedHash.length > 0 &&
            (await bcrypt.compare(password, storedHash));

        if (!isValidPassword) {
            return res.status(401).json({
                ok: false,
                error: "Invalid email or password",
            });
        }

        const normalizedRole = normalizeRole(user.role);
        if (normalizedRole === "staff") {
            return res.status(403).json({
                ok: false,
                code: "STAFF_PORTAL_REQUIRED",
                error: "Staff accounts must sign in through the staff portal",
                redirectTo: "/staff/login",
            });
        }

        const resolvedUserId = user.user_id ?? user._id.toString();

        req.session.regenerate((err) => {
        if (err) {
            console.error("Session regenerate error:", err);
            return res.status(500).json({
            ok: false,
            error: "Authentication failed",
            });
        }

        req.session.userId = resolvedUserId;
        req.session.userEmail = user.email;
        req.session.role = normalizedRole || "user";
        req.session.isStaff = false;

        req.session.save((saveErr) => {
            if (saveErr) {
            console.error("Session save error:", saveErr);
            return res.status(500).json({
                ok: false,
                error: "Authentication failed",
                });
            }

            return res.status(200).json({
                ok: true,
                authorized: true,
                isStaff: false,
                user: {
                    user_id: resolvedUserId,
                    email: user.email,
                    role: req.session.role,
                    isStaff: false,
                },
            });
        });
        });
    } catch (err) {
    console.error("GearRig login error:", err);
    return res.status(500).json({
        ok: false,
        error: "Authentication failed",
        });
    }
});

export default router;