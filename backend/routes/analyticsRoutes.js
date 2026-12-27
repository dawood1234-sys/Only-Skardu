import express from "express";
import { trackPageView, getAnalytics } from "../controllers/analyticsController.js";
import { isAuthenticatedUser, authorizeRoles } from "../utils/userAuth.js";

const analyticsRouter = express.Router();

analyticsRouter.post("/track", trackPageView);
analyticsRouter.get("/", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), getAnalytics);

export default analyticsRouter;
