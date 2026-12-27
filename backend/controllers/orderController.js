import Order from "../models/orderModel.js";
import Cart from "../models/cartModel.js";
import Product from "../models/productModel.js";
import getStripe from "../utils/stripe.js";

export const createOrder = async (req, res) => {
    try {
        const { shippingInfo, paymentIntentId } = req.body;

        const shippingFields = ["fullName", "address", "city", "state", "pincode", "phone"];
        if (!shippingInfo || shippingFields.some((field) =>
            typeof shippingInfo[field] !== "string" || !shippingInfo[field].trim() || shippingInfo[field].length > 250
        )) {
            return res.status(400).json({ success: false, message: "Complete all shipping information fields" });
        }
        if (!paymentIntentId) {
            return res.status(400).json({
                success: false,
                message: "Payment is required to place an order",
            });
        }

        const existingOrder = await Order.findOne({ "paymentInfo.id": paymentIntentId, user: req.user._id });
        if (existingOrder) {
            return res.status(200).json({ success: true, message: "Order already placed", order: existingOrder });
        }

        const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty",
            });
        }

        for (const item of cart.items) {
            if (!item.product || item.product.stocks < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `${item.product?.title || "A product"} does not have enough stock`,
                });
            }
        }

        const items = cart.items.map((item) => ({
            product: item.product._id,
            title: item.product.title,
            price: item.product.discountPrice ?? item.product.price,
            quantity: item.quantity,
        }));
        const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

        const paymentIntent = await getStripe().paymentIntents.retrieve(paymentIntentId);
        if (
            !paymentIntent ||
            paymentIntent.status !== "succeeded" ||
            paymentIntent.metadata?.userId !== req.user._id.toString() ||
            paymentIntent.amount !== Math.round(totalAmount * 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment could not be verified",
            });
        }

        const reservedItems = [];
        for (const item of cart.items) {
            const reserved = await Product.findOneAndUpdate(
                { _id: item.product._id, stocks: { $gte: item.quantity } },
                { $inc: { stocks: -item.quantity, unitsSold: item.quantity } },
                { new: true }
            );
            if (!reserved) {
                await Promise.all(reservedItems.map(({ productId, quantity }) =>
                    Product.findByIdAndUpdate(productId, { $inc: { stocks: quantity, unitsSold: -quantity } })
                ));
                try {
                    await getStripe().refunds.create({ payment_intent: paymentIntent.id });
                } catch (refundError) {
                    console.error("Unable to refund payment after stock conflict:", refundError.message);
                    return res.status(502).json({ success: false, message: "Stock changed and automatic refund failed. Contact store support with your payment receipt." });
                }
                return res.status(409).json({ success: false, message: "Stock changed while checkout was in progress. Your payment was refunded; please review your cart." });
            }
            reservedItems.push({ productId: item.product._id, quantity: item.quantity });
        }

        let order;
        try {
            order = await Order.create({
                user: req.user._id,
                items,
                shippingInfo,
                totalAmount,
                paymentInfo: { id: paymentIntent.id, status: paymentIntent.status },
                isPaid: true,
                paidAt: Date.now(),
            });
        } catch (error) {
            await Promise.all(reservedItems.map(({ productId, quantity }) =>
                Product.findByIdAndUpdate(productId, { $inc: { stocks: quantity, unitsSold: -quantity } })
            ));
            try {
                await getStripe().refunds.create({ payment_intent: paymentIntent.id });
            } catch (refundError) {
                console.error("Unable to refund payment after order creation failure:", refundError.message);
                return res.status(502).json({ success: false, message: "Order creation failed and automatic refund failed. Contact store support with your payment receipt." });
            }
            throw error;
        }

        cart.items = [];
        await cart.save();

        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order,
        });
    } catch (error) {
        console.error("Order placement failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to place order. If your card was charged, contact store support." });
    }
};

export const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            orders,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error,
        });
    }
};

export const getOrderDetail = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(400).json({
                success: false,
                message: "Order not found",
            });
        }

        if (order.user.toString() !== req.user._id.toString() && !["admin", "superAdmin"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to view this order",
            });
        }

        return res.status(200).json({
            success: true,
            order,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error,
        });
    }
};
