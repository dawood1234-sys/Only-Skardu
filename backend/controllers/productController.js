import Product from "../models/productModel.js"
import { validateProductFields } from "../utils/productValidation.js";

export const createProduct = async (req, res) => {
    try {
        const fields = productFields(req.body);
        validateProductFields(fields);
        const product = await Product.create(fields);
        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });
    } catch (error) {
        return res.status(error.name === "ValidationError" || error.name === "Error" ? 400 : 500).json({
            success: false,
            message: error.message || "Unable to create product",
        });
    }
}

const productFields = (body) => {
    const fields = {};
    for (const key of ["title", "description", "price", "category", "images", "stocks", "discountPrice", "status", "featured"]) {
        if (body[key] !== undefined) fields[key] = body[key];
    }
    return fields;
};

export const getAllProducts = async (req,res) => {
    try {
        const filter = { status: { $ne: "inactive" } };
        const { q, category, min, max, inStock, sort } = req.query;
        if ((min !== undefined && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
            (max !== undefined && (!Number.isFinite(Number(max)) || Number(max) < 0)) ||
            (min !== undefined && max !== undefined && Number(min) > Number(max))) {
            return res.status(400).json({ success: false, message: "Provide a valid non-negative price range" });
        }
        const safeQuery = String(q || "").slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (safeQuery) filter.$or = [
            { title: { $regex: safeQuery, $options: "i" } },
            { description: { $regex: safeQuery, $options: "i" } },
        ];
        if (category) filter.category = { $in: String(category).split(",").slice(0, 20) };
        if (min !== undefined || max !== undefined) {
            filter.price = {};
            if (min !== undefined && Number.isFinite(Number(min))) filter.price.$gte = Number(min);
            if (max !== undefined && Number.isFinite(Number(max))) filter.price.$lte = Number(max);
        }
        if (inStock === "1") filter.stocks = { $gt: 0 };
        const sortOptions = {
            featured: { featured: -1, createdAt: -1 },
            "price-asc": { price: 1 },
            "price-desc": { price: -1 },
            newest: { createdAt: -1 },
            "name-asc": { title: 1 },
            "name-desc": { title: -1 },
            popular: { unitsSold: -1, createdAt: -1 },
        };
        const products = await Product.find(filter).sort(sortOptions[sort] || sortOptions.featured).limit(200);

        return res.status(200).json({
            success: true,
            message: "Products fetched successfully",
            products
        })
    } catch (error) {
        return res.status(500).json({
            success : false,
            error
        })
    }
}

export const getManagedProducts = async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 }).limit(500);
        return res.status(200).json({ success: true, products });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load products" });
    }
};

export const productDetail = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if(!product || product.status === "inactive") {
            return res.status(404).json({
                success : false,
                message: "Product not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            product
        })
    } catch (error) {
        return res.status(500).json({
            success : false,
            error
        })
    }
}

export const updateProduct = async (req, res) => {
    try {
        const fields = productFields(req.body);
        let product = await Product.findById(req.params.id);
        if(!product) {
            return res.status(404).json({
                success : false,
                message: "Product not found"
            })
        }
        validateProductFields(fields, product);
        product = await Product.findByIdAndUpdate(product._id, fields, {new: true, runValidators: true});
        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        })
    } catch (error) {
        return res.status(error.name === "ValidationError" || error.name === "Error" ? 400 : 500).json({
            success : false,
            message: error.message || "Unable to update product",
        })
    }
}

export const deleteProduct = async (req, res) => {
    try {
        let product = await Product.findById(req.params.id);
        if(!product) {
            return res.status(400).json({
                success : false,
                message: "Product not found"
            })
        }

        await Product.findByIdAndDelete(product._id);
        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        })
    } catch (error) {
        return res.status(500).json({
            success : false,
            error
        })
    }
}