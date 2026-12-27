import User from "../models/userModel.js";
import Product from "../models/productModel.js";
import Order from "../models/orderModel.js";

const ORDER_STATUSES = ["Processing", "Shipped", "Delivered", "Cancelled"];

export const createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Name, valid email, and password of at least 8 characters are required" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }
    const admin = await User.create({ name: name.trim(), email: normalizedEmail, password, role: "admin" });
    const safeAdmin = await User.findById(admin._id).select("-password -resetPasswordToken -resetPasswordExpire");
    return res.status(201).json({ success: true, user: safeAdmin });
  } catch (error) {
    return res.status(error.name === "ValidationError" ? 400 : 500).json({
      success: false,
      message: error.name === "ValidationError" ? error.message : "Unable to create administrator",
    });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You cannot change your own role" });
    }
    const { role } = req.body;
    if (!["customer", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be customer or admin" });
    }
    const existingUser = await User.findById(req.params.id);
    if (!existingUser) return res.status(404).json({ success: false, message: "User not found" });
    if (existingUser.role === "superAdmin") {
      return res.status(403).json({ success: false, message: "Super Admin accounts cannot be changed here" });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select("-password -resetPasswordToken -resetPasswordExpire");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to update account role" });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password -resetPasswordToken -resetPasswordExpire");
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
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

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const wasCancelled = order.status === "Cancelled";
    const isNowCancelled = status === "Cancelled";

    if (isNowCancelled && !wasCancelled) {
      await Promise.all(
        order.items.map((item) =>
          Product.findByIdAndUpdate(item.product, { $inc: { stocks: item.quantity, unitsSold: -item.quantity } })
        )
      );
    } else if (!isNowCancelled && wasCancelled) {
      const reserved = [];
      for (const item of order.items) {
        const product = await Product.findOneAndUpdate(
          { _id: item.product, stocks: { $gte: item.quantity } },
          { $inc: { stocks: -item.quantity, unitsSold: item.quantity } },
          { new: true }
        );
        if (!product) {
          await Promise.all(reserved.map(({ productId, quantity }) =>
            Product.findByIdAndUpdate(productId, { $inc: { stocks: quantity, unitsSold: -quantity } })
          ));
          return res.status(409).json({ success: false, message: "Order cannot be reopened because one or more products are out of stock" });
        }
        reserved.push({ productId: item.product, quantity: item.quantity });
      }
    }

    order.status = status;
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, totalProducts, usersByRoleAgg, productsByCategoryAgg, stockAgg, totalOrders, salesAgg] =
      await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
        User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
        Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
        Product.aggregate([{ $group: { _id: null, totalStock: { $sum: "$stocks" } } }]),
        Order.countDocuments(),
        Order.aggregate([{ $match: { isPaid: true } }, { $group: { _id: null, totalSales: { $sum: "$totalAmount" } } }]),
      ]);

    const usersByRole = usersByRoleAgg.map((r) => ({ role: r._id || "user", count: r.count }));
    const productsByCategory = productsByCategoryAgg.map((c) => ({ category: c._id || "Uncategorized", count: c.count }));
    const totalAdmins = usersByRole.filter((r) => ["admin", "superAdmin"].includes(r.role)).reduce((sum, r) => sum + r.count, 0);
    const totalStock = stockAgg[0]?.totalStock || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalAdmins,
        totalStock,
        totalOrders,
        totalSales: salesAgg[0]?.totalSales || 0,
        usersByRole,
        productsByCategory,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error,
    });
  }
};
