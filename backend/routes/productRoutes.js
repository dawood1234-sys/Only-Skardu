import express from "express";
const productRouter = express.Router();
import {isAuthenticatedUser, authorizeRoles} from "../utils/userAuth.js";
import { createProduct, getAllProducts, updateProduct, productDetail, deleteProduct, getManagedProducts } from "../controllers/productController.js";

productRouter.post("/create-product", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), createProduct);
productRouter.get("/manage", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), getManagedProducts);
productRouter.get("/get-all-products", getAllProducts);
productRouter.put("/update-product/:id", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), updateProduct);
productRouter.delete("/delete-product/:id", isAuthenticatedUser, authorizeRoles("admin", "superAdmin"), deleteProduct);
productRouter.get("/product-detail/:id", productDetail);

export default productRouter