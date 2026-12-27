import express from "express";
import { createCategory, deleteCategory, getCategories } from "../controllers/categoryController.js";
import { isAuthenticatedUser, authorizeRoles } from "../utils/userAuth.js";

const categoryRouter = express.Router();

categoryRouter.get("/", getCategories);
categoryRouter.post("/", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), createCategory);
categoryRouter.delete("/:id", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), deleteCategory);

export default categoryRouter;
