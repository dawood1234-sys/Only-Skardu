import { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import api from "../../api/axios";

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const loadCategories = async () => {
    try {
      const { data } = await api.get("/categories");
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get("/categories")
      .then(({ data }) => { if (active) setCategories(data.categories || []); })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Unable to load categories."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/categories", { name });
      setName("");
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create category.");
    }
  };

  const handleDelete = async (category) => {
    if (!category._id || !window.confirm(`Remove the "${category.name}" category?`)) return;
    setBusyId(category._id);
    setError("");
    try {
      await api.delete(`/categories/${category._id}`);
      setCategories((items) => items.filter((item) => item._id !== category._id));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete category.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Categories</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Categories used by active products are also listed here.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</p>}
      <form onSubmit={handleCreate} className="flex max-w-xl gap-3">
        <input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="New category name" className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900" />
        <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"><FiPlus /> Add category</button>
      </form>
      <div className="max-w-xl divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
        {loading ? <p className="p-5 text-sm text-gray-500">Loading categories...</p> : categories.length === 0 ? <p className="p-5 text-sm text-gray-500">No categories yet.</p> : categories.map((category) => (
          <div key={category._id || category.name} className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{category.name}</span>
            {category._id && <button type="button" disabled={busyId === category._id} onClick={() => handleDelete(category)} aria-label={`Delete ${category.name}`} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-500/10"><FiTrash2 size={16} /></button>}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminCategories;
