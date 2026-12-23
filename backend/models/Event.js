import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    event_date: { type: Date, required: true }, // a whole day, stored as midnight UTC
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
}, {
    timestamps: true
});

export default mongoose.model("Event", eventSchema);
