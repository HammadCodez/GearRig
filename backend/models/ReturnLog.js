import mongoose from "mongoose";

export const USABLE_CONDITIONS = ["EXCELLENT", "GOOD", "FAIR"];
export const DAMAGED_CONDITIONS = ["DAMAGED", "BROKEN"];
// MISSING closes units that the borrower did not bring back
export const RETURN_CONDITIONS = [...USABLE_CONDITIONS, ...DAMAGED_CONDITIONS, "MISSING"];

export const returnLogSchema = new mongoose.Schema({
    qty_returned: { type: Number, required: true, min: 1 },
    return_date: { type: Date, required: true, default: Date.now },
    condition_in_rating: {
        type: String,
        enum: RETURN_CONDITIONS,
        required: true,
        default: "FAIR",
    },
    condition_in_notes: { type: String, trim: true, default: null },
    receive_staff: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
});

export default mongoose.model("ReturnLog", returnLogSchema);
