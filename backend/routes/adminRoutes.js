import express from "express";
const adminRouter = express.Router();
import { isAuthenticatedUser, authorizeRoles } from "../utils/userAuth.js";
import {
  getDashboardStats,
  getAllUsers,
  getAllOrders,
  updateOrderStatus,
  createAdmin,
  updateUserRole,
} from "../controllers/adminController.js";

adminRouter.get("/stats", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), getDashboardStats);
adminRouter.get("/users", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), getAllUsers);
adminRouter.get("/orders", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), getAllOrders);
adminRouter.put("/orders/:id/status", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), updateOrderStatus);
adminRouter.post("/admins", isAuthenticatedUser, authorizeRoles("superAdmin"), createAdmin);
adminRouter.put("/users/:id/role", isAuthenticatedUser, authorizeRoles("superAdmin"), updateUserRole);

export default adminRouter;
