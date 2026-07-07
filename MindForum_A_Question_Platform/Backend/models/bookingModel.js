import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
    experience: { type: mongoose.Schema.Types.ObjectId, ref: "Experience", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: "" },
    participants: { type: Number, required: true, min: 1, default: 1 },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
    bookingId: { type: String, unique: true }
}, { timestamps: true });

// Auto-generate a short booking ID before saving
bookingSchema.pre("save", function (next) {
    if (!this.bookingId) {
        this.bookingId = "EL-" + Date.now().toString(36).toUpperCase();
    }
    next();
});

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
