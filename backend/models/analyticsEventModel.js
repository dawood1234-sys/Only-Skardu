import mongoose from "mongoose";

const analyticsEventSchema = new mongoose.Schema({
    visitorId: { type: String, required: true, maxlength: 64 },
    sessionId: { type: String, required: true, maxlength: 64 },
    path: { type: String, required: true, maxlength: 300 },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
}, {
    timestamps: { createdAt: true, updatedAt: false },
});

analyticsEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });
analyticsEventSchema.index({ visitorId: 1, sessionId: 1, createdAt: -1 });

const AnalyticsEvent = mongoose.model("AnalyticsEvent", analyticsEventSchema);
export default AnalyticsEvent;
