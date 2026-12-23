import session from "express-session";
import MongoStore from "connect-mongo";
import { connectDB } from "./db.js";

export const SESSION_COOKIE = "gearrig_db";
const ONE_DAY_SECONDS = 60 * 60 * 24;

export function createSessionMiddleware() {
	const isProduction = process.env.NODE_ENV === "production";
	const secret = process.env.SESSION_SECRET;
	if (isProduction && (!secret || secret.length < 32)) {
		throw new Error("SESSION_SECRET must be set to at least 32 characters in production");
	}

	return session({
		name: SESSION_COOKIE,
		secret: secret || "dev-secret-change-in-production",
		resave: false,
		saveUninitialized: false,
		// Kept in MongoDB, so a server restart does not log everyone out
		store: MongoStore.create({
			clientPromise: connectDB().then((connection) => connection.getClient()),
			collectionName: "sessions",
			ttl: ONE_DAY_SECONDS,
		}),
		cookie: {
			httpOnly: true,
			sameSite: "lax",
			secure: isProduction,
			maxAge: ONE_DAY_SECONDS * 1000,
		},
	});
}
