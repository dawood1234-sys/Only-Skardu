import Category from "../models/categoryModel.js";
import Product from "../models/productModel.js";

export const getCategories = async (_req, res) => {
  try {
    const [storedCategories, productCategories] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      Product.distinct("category", { status: { $ne: "inactive" } }),
    ]);
    const byName = new Map(storedCategories.map((category) => [category.name.toLowerCase(), category]));
    for (const name of productCategories) {
      if (name && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { name });
    }
    return res.status(200).json({
      success: true,
      categories: [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)),
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load categories" });
  }
};

export const createCategory = async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 100) return res.status(400).json({ success: false, message: "Category name is required (maximum 100 characters)" });
    const category = await Category.create({ name });
    return res.status(201).json({ success: true, category });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This category already exists" });
    return res.status(error.name === "ValidationError" ? 400 : 500).json({
      success: false,
      message: error.name === "ValidationError" ? error.message : "Unable to create category",
    });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    if (await Product.exists({ category: category.name })) {
      return res.status(409).json({ success: false, message: "Move or delete products in this category before removing it" });
    }
    await category.deleteOne();
    return res.status(200).json({ success: true, message: "Category deleted" });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to delete category" });
  }
};
