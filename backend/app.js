import "dotenv/config";
import express from "express";
import session from "express-session";
import cors from "cors";

import { requireDB, getDBHealth } from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import checkoutRoutes from "./routes/checkoutRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();
const ALLOWED_ORIGIN = (process.env.CORS_ORIGIN || "http://localhost:5173")
	.split(",").map((o) => o.trim()).filter(Boolean);

app.use(
	cors({
		origin: ALLOWED_ORIGIN,
		methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
		credentials: true,
	})
);

app.use(express.json());

app.use(
	session({
		name: "gearrig_db",
		secret: process.env.SESSION_SECRET || "dev-secret-change-in-production",
		resave: false,
		saveUninitialized: false,
		cookie: {
			httpOnly: true,
			sameSite: "lax",
			secure: process.env.NODE_ENV === "production",
			maxAge: 1000 * 60 * 60 * 24, // 1 day
		},
	})
);

app.get('/', (req, res) => {
    res.status(200).send("Greetings from GearRig express backend server")
})

app.use('/product', requireDB, productRoutes);
app.use('/user', requireDB, userRoutes);
app.use("/checkout", requireDB, checkoutRoutes);
app.use("/staff", requireDB, staffRoutes);

// mongoDB health check endpoint
app.get("/health", async (req, res) => {
	const db = await getDBHealth();
	const httpStatus = db.ok ? 200 : 503;

	res.status(httpStatus).json({
		server: "ok",
		db,
	});
});

app.use(notFound);
app.use(errorHandler);

export default app;
