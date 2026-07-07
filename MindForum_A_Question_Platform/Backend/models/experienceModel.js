import mongoose from "mongoose";

const experienceSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
        type: String,
        required: true,
        enum: ["trekking", "workshop", "photography", "cultural", "other"]
    },
    location: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    duration: { type: String, default: "2-3 hours" },
    price: { type: Number, required: true, min: 0 },
    capacity: { type: Number, required: true, min: 1 },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    image: { type: String, default: "" },
    difficulty: { type: String, enum: ["Easy", "Moderate", "Hard"], default: "Easy" },
    includes: [{ type: String }],
    meetingPoint: { type: String, default: "" },
    status: { type: String, enum: ["upcoming", "ongoing", "completed", "cancelled"], default: "upcoming" },
    registrations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Booking" }]
}, { timestamps: true });

const Experience = mongoose.model("Experience", experienceSchema);
export default Experience;
