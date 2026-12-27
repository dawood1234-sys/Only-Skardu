import mongoose from "mongoose";
import AnalyticsEvent from "../models/analyticsEventModel.js";
import Order from "../models/orderModel.js";
import Product from "../models/productModel.js";
import User from "../models/userModel.js";

export const getRange = (query) => {
    const end = query.to ? new Date(query.to) : new Date();
    const start = query.from ? new Date(query.from) : new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start >= end) return null;
    const maxDays = 366;
    if (end.getTime() - start.getTime() > maxDays * 24 * 60 * 60 * 1000) return null;
    return { start, end };
};

export const trackPageView = async (req, res) => {
    try {
        const { visitorId, sessionId, path } = req.body;
        if (typeof visitorId !== "string" || !/^[a-zA-Z0-9-]{20,64}$/.test(visitorId) ||
            typeof sessionId !== "string" || !/^[a-zA-Z0-9-]{20,64}$/.test(sessionId) ||
            typeof path !== "string" || !path.startsWith("/") || path.length > 300 ||
            path.startsWith("//") || path.includes("://")) {
            return res.status(400).json({ success: false, message: "Invalid page view event" });
        }
        const productMatch = path.match(/^\/product\/([a-f\d]{24})$/i);
        const productId = productMatch && mongoose.isValidObjectId(productMatch[1]) ? productMatch[1] : null;
        const recentEvent = await AnalyticsEvent.exists({
            visitorId,
            sessionId,
            path,
            createdAt: { $gte: new Date(Date.now() - 30 * 1000) },
        });
        if (!recentEvent) await AnalyticsEvent.create({ visitorId, sessionId, path, product: productId });
        return res.status(202).json({ success: true });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to record analytics event" });
    }
};

export const getAnalytics = async (req, res) => {
    try {
        const range = getRange(req.query);
        if (!range) return res.status(400).json({ success: false, message: "Provide a valid date range of at most 366 days" });
        const dateFilter = { createdAt: { $gte: range.start, $lt: range.end } };
        const orderFilter = { createdAt: dateFilter.createdAt, isPaid: true };
        const trafficBy = (format) => AnalyticsEvent.aggregate([
            { $match: dateFilter },
            { $group: {
                _id: { $dateToString: { format, date: "$createdAt" } },
                sessions: { $addToSet: "$sessionId" },
                visitors: { $addToSet: "$visitorId" },
                pageViews: { $sum: 1 },
            } },
            { $project: {
                date: "$_id",
                visitors: { $size: "$sessions" },
                uniqueVisitors: { $size: "$visitors" },
                pageViews: 1,
            } },
            { $sort: { date: 1 } },
        ]);

        const [
            pageViews,
            totalVisitors,
            uniqueVisitors,
            dailyTraffic,
            weeklyTraffic,
            monthlyTraffic,
            popularPages,
            productViews,
            registeredUsers,
            orders,
            sales,
            salesPerformance,
        ] = await Promise.all([
            AnalyticsEvent.countDocuments(dateFilter),
            AnalyticsEvent.distinct("sessionId", dateFilter),
            AnalyticsEvent.distinct("visitorId", dateFilter),
            trafficBy("%Y-%m-%d"),
            trafficBy("%G-W%V"),
            trafficBy("%Y-%m"),
            AnalyticsEvent.aggregate([
                { $match: dateFilter },
                { $group: { _id: "$path", views: { $sum: 1 } } },
                { $sort: { views: -1 } },
                { $limit: 8 },
            ]),
            AnalyticsEvent.aggregate([
                { $match: { ...dateFilter, product: { $ne: null } } },
                { $group: { _id: "$product", views: { $sum: 1 } } },
                { $sort: { views: -1 } },
                { $limit: 8 },
                { $lookup: { from: Product.collection.name, localField: "_id", foreignField: "_id", as: "product" } },
                { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
                { $project: { productId: "$_id", title: "$product.title", views: 1 } },
            ]),
            User.countDocuments({ createdAt: dateFilter.createdAt }),
            Order.countDocuments(orderFilter),
            Order.aggregate([
                { $match: orderFilter },
                { $group: { _id: null, totalSales: { $sum: "$totalAmount" } } },
            ]),
            Order.aggregate([
                { $match: orderFilter },
                { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, orders: { $sum: 1 }, sales: { $sum: "$totalAmount" } } },
                { $sort: { _id: 1 } },
            ]),
        ]);

        return res.status(200).json({
            success: true,
            range: { from: range.start, to: range.end },
            analytics: {
                totalVisitors: totalVisitors.length,
                uniqueVisitors: uniqueVisitors.length,
                totalPageViews: pageViews,
                dailyTraffic,
                weeklyTraffic,
                monthlyTraffic,
                popularPages,
                productViews,
                registeredUsers,
                totalOrders: orders,
                totalSales: sales[0]?.totalSales || 0,
                salesPerformance,
            },
        });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load analytics" });
    }
};
