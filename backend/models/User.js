import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { type: String, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ["student", "staff"], required: true },
}, {
    timestamps: true
});

export default mongoose.model("User", userSchema);
