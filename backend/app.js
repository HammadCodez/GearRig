import "dotenv/config";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { requireDB, getDBHealth } from "./config/db.js";
import { createSessionMiddleware } from "./config/session.js";
import productRoutes from "./routes/productRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import checkoutRoutes from "./routes/checkoutRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const ALLOWED_ORIGIN = (process.env.CORS_ORIGIN || "http://localhost:5173")
	.split(",").map((o) => o.trim()).filter(Boolean);
const FRONTEND_DIR = fileURLToPath(new URL("../react-frontend/dist", import.meta.url));

// Hosting services put one proxy in front of the app. Needed for secure cookies and real client IPs.
if (IS_PRODUCTION) app.set("trust proxy", 1);

app.use(helmet({
	contentSecurityPolicy: {
		directives: { "upgrade-insecure-requests": IS_PRODUCTION ? [] : null },
	},
}));

// mongoDB health check endpoint
app.get("/health", async (req, res) => {
	const db = await getDBHealth();
	res.status(db.ok ? 200 : 503).json({
		server: "ok",
		db: { ok: db.ok, status: db.status },
	});
});

// When the frontend has been built, this server also serves it, so one address runs the whole app
if (existsSync(FRONTEND_DIR)) {
	app.use(express.static(FRONTEND_DIR));
	app.use((req, res, next) => {
		// Opening or refreshing a page asks for HTML. API calls from the website do not.
		const wantsPage = req.method === "GET" && req.accepts(["json", "html"]) === "html";
		return wantsPage ? res.sendFile("index.html", { root: FRONTEND_DIR }) : next();
	});
}

app.use(
	cors({
		origin: ALLOWED_ORIGIN,
		methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
		credentials: true,
	})
);

app.use(express.json());
app.use(requireDB);
app.use(createSessionMiddleware());

app.use("/product", productRoutes);
app.use("/user", userRoutes);
app.use("/event", eventRoutes);
app.use("/checkout", checkoutRoutes);
app.use("/staff", staffRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
