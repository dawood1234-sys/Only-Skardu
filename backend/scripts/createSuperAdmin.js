import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/userModel.js";

dotenv.config();

const bootstrap = async () => {
  const { DB_URL, SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;
  if (!DB_URL || !SUPER_ADMIN_NAME || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) {
    throw new Error("Set DB_URL, SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD in backend/.env");
  }
  if (SUPER_ADMIN_PASSWORD.length < 12) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 12 characters");
  }

  await mongoose.connect(DB_URL);
  const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing && existing.role !== "superAdmin") {
    throw new Error("This email already belongs to an account; choose a new email instead of changing its role");
  }
  if (!existing) {
    await User.create({
      name: SUPER_ADMIN_NAME.trim(),
      email,
      password: SUPER_ADMIN_PASSWORD,
      role: "superAdmin",
    });
  }
  console.log(existing ? "Super Admin already exists." : "Super Admin created successfully.");
};

bootstrap()
  .catch((error) => {
    console.error("Super Admin setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
