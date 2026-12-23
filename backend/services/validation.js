import mongoose from "mongoose";
import { ServiceError } from "./errors.js";

export function requireObjectId(value, label) {
    if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value)) {
        throw new ServiceError(400, `Invalid ${label}`);
    }
    return value;
}

export function requirePositiveInt(value, label, max = 10000) {
    if (!Number.isInteger(value) || value < 1 || value > max) {
        throw new ServiceError(400, `${label} must be a whole number from 1 to ${max}`);
    }
    return value;
}

export function requireText(value, label, { min = 1, max = 500 } = {}) {
    const text = typeof value === "string" ? value.trim() : "";
    if (text.length < min || text.length > max) {
        throw new ServiceError(400, `${label} must be ${min} to ${max} characters`);
    }
    return text;
}

export function optionalText(value, label, max = 500) {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value !== "string" || value.trim().length > max) {
        throw new ServiceError(400, `${label} must be text of at most ${max} characters`);
    }
    return value.trim() || null;
}
