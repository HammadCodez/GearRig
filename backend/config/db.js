import mongoose from "mongoose";

const MONGODB_URI =
process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/gearrig_db";

const READY_STATE_MAP = {
	0: "disconnected",
	1: "connected",
	2: "connecting",
	3: "disconnecting",
};

let connectionPromise = null;

export async function connectDB() {
	if (mongoose.connection.readyState === 1) {
		return mongoose.connection;
	}

	if (!connectionPromise) {
		connectionPromise = mongoose
		.connect(MONGODB_URI)
		.then((conn) => {
			console.log("MongoDB connected");
			return conn.connection;
		})
		.catch((err) => {
			connectionPromise = null;
			throw err;
		});
	}

	return connectionPromise;
}

// Express middleware for active DB connection
export async function requireDB(req, res, next) {
	try {
		await connectDB();
		next();
	} catch (err) {
		console.error("Database middleware check failed:", err.message);
		res.status(503).json({
			ok: false,
			error: "Database connection unavailable",
		});
	}
}

// health endpoint
export async function getDBHealth() {
	try {
		await connectDB();
		const state = mongoose.connection.readyState;
		return {
		ok: state === 1,
		readyState: state,
		status: READY_STATE_MAP[state] ?? "unknown",
		database: mongoose.connection.name,
		};
	} catch (err) {
		const state = mongoose.connection.readyState;
		return {
		ok: false,
		readyState: state,
		status: READY_STATE_MAP[state] ?? "unknown",
		database: mongoose.connection.name || null,
		error: err.message,
		};
	}
}