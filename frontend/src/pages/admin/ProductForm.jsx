import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { FiArrowLeft, FiImage } from "react-icons/fi";
import api from "../../api/axios";

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const emptyForm = {
  title: "",
  description: "",
  price: "",
  category: "",
  stocks: 1,
  discountPrice: "",
  status: "active",
  featured: false,
};

const inputClass =
  "w-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500";
const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

const ProductForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [imageFiles, setImageFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get("/categories").then(({ data }) => setCategories(data.categories || [])).catch((err) => {
      setError(err.response?.data?.message || "Failed to load categories.");
    });
  }, []);

  useEffect(() => () => {
    previews.forEach((preview) => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    });
  }, [previews]);

  useEffect(() => {
    if (!isEdit) return;
    const fetchProduct = async () => {
      try {
        const { data } = await api.get(`/products/product-detail/${id}`);
        const product = data.product;
        setForm({
          title: product.title || "",
          description: product.description || "",
          price: product.price ?? "",
          category: product.category || "",
          stocks: product.stocks ?? 1,
          discountPrice: product.discountPrice ?? "",
          status: product.status || "active",
          featured: product.featured || false,
        });
        setPreviews((product.images || []).map((image) => image.url));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load product.");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 5 || files.some((file) => !file.type.startsWith("image/") || file.size > 1_500_000)) {
      setError("Choose up to five images, each smaller than 1.5 MB.");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFiles(files);
    setPreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isEdit && imageFiles.length === 0) {
      setError("Please upload a product image.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        price: Number(form.price),
        category: form.category,
        stocks: Number(form.stocks),
        discountPrice: form.discountPrice === "" ? null : Number(form.discountPrice),
        status: form.status,
        featured: Boolean(form.featured),
      };

      if (imageFiles.length > 0) {
        payload.images = await Promise.all(imageFiles.map(async (file, index) => ({
          public_id: `${Date.now()}-${index}-${file.name}`,
          url: await fileToBase64(file),
        })));
      }

      if (isEdit) {
        await api.put(`/products/update-product/${id}`, payload);
      } else {
        await api.post("/products/create-product", payload);
      }
      navigate("/admin/products");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">Loading product...</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/admin/products" className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-brand-600 dark:hover:text-brand-400">
        <FiArrowLeft size={16} /> Back to products
      </Link>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 transition-colors">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6">{isEdit ? "Edit Product" : "Add Product"}</h2>

        {error && (
          <div className="mb-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg px-4 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex justify-center">
            <label htmlFor="image" className="relative cursor-pointer group">
              <div className="flex min-h-24 max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-gray-100 p-2 transition-colors group-hover:border-brand-500 dark:border-gray-700 dark:bg-gray-800">
                {previews.length > 0 ? previews.map((preview, index) => (
                  <img key={`${preview.slice(0, 32)}-${index}`} src={preview} alt={`Product preview ${index + 1}`} className="h-20 w-20 rounded-lg object-cover" />
                )) : (
                  <FiImage className="text-gray-400" size={24} />
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-brand-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                +
              </span>
              <input id="image" type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div>
            <label className={labelClass}>Title</label>
            <input
              type="text"
              name="title"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="Product title"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              required
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Product description"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Price</label>
              <input
                type="number"
                name="price"
                required
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="0.00"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Stock</label>
              <input
                type="number"
                name="stocks"
                required
                min="0"
                value={form.stocks}
                onChange={handleChange}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Discount price (optional)</label>
              <input type="number" name="discountPrice" min="0" step="0.01" value={form.discountPrice} onChange={handleChange} placeholder="No discount" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Product status</label>
              <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" name="featured" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-amber-500" />
            Feature this product on the homepage
          </label>

          <div>
            <label className={labelClass}>Category</label>
            <select
              name="category"
              required
              value={form.category}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Choose a category</option>
              {categories.map((category) => <option key={category.name} value={category.name}>{category.name}</option>)}
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {submitting ? "Saving..." : isEdit ? "Save Changes" : "Add Product"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProductForm;
