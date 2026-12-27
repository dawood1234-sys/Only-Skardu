import express from "express";
const app = express();
import Connection from "./db/conn.js";
import dotenv from "dotenv"
import cookieParser from "cookie-parser"
import cors from "cors"
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import productRouter from "./routes/productRoutes.js";
import userRouter from "./routes/userRoutes.js";
import adminRouter from "./routes/adminRoutes.js";
import cartRouter from "./routes/cartRoutes.js";
import wishlistRouter from "./routes/wishlistRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import paymentRouter from "./routes/paymentRoutes.js";
import analyticsRouter from "./routes/analyticsRoutes.js";
import categoryRouter from "./routes/categoryRoutes.js";

dotenv.config()
const PORT = process.env.PORT || 5000
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(express.json({ limit: "12mb" }));
app.use(cookieParser())
app.use("/api/v1/products", productRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/wishlist", wishlistRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/payment", paymentRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use("/api/v1/categories", categoryRouter);

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({ success: true, database: "connected" });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use((error, _req, res, _next) => {
  console.error("API request failed:", error.message);
  const status = error.status || error.statusCode || 500;
  res.status(status).json({
    success: false,
    message: status < 500 ? error.message : "An unexpected server error occurred",
  });
});

export const startServer = async () => {
  if (!process.env.DB_URL || !process.env.JWT_SECRET_KEY || process.env.JWT_SECRET_KEY.length < 32) {
    throw new Error("DB_URL and a JWT_SECRET_KEY of at least 32 characters must be configured");
  }
  await Connection();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  });
}

// http://localhost:5000/api/v1/products/create-product
export default app;
