import "dotenv/config";
import express from "express";
import session from "express-session";
import cors from "cors";

import { connectDB, requireDB, getDBHealth } from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import checkoutRoutes from "./routes/checkoutRoutes.js";
import staffRoutes from "./routes/staffRoutes.js"

const app = express();
const PORT = process.env.PORT || 5000;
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
    console.log('got request');
    res.status(200).send("Greetings from GearRig express backend server")
})

app.use('/product', requireDB, productRoutes);
app.use('/user', requireDB, userRoutes);
app.use('/checkout', requireDB, checkoutRoutes);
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


// db connect function may be imorted from a config file
async function startServer() {
	try {
		await connectDB();
		app.listen(PORT, () => {
			console.log(`listening on port ${PORT}`);
		});
	} catch (err) {
		console.error("Failed to start server:", err);
		process.exit(1);
	}
}

startServer();