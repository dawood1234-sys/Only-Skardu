import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiLock } from "react-icons/fi";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ newPassword: "", confirmNewPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.newPassword !== form.confirmNewPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post(`/users/reset-password/${token}`, form);
      login(data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "This reset link is invalid or expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Link to="/login" className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand-600 dark:text-gray-400">
          <FiArrowLeft size={16} /> Back to login
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Choose a new password</h1>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {["newPassword", "confirmNewPassword"].map((field) => (
            <label key={field} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {field === "newPassword" ? "New password" : "Confirm new password"}
              <span className="mt-1 flex items-center gap-2 rounded-lg border border-gray-200 px-3 dark:border-gray-700">
                <FiLock className="text-gray-400" />
                <input type="password" required minLength={8} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="w-full bg-transparent py-2.5 text-sm outline-none" />
              </span>
            </label>
          ))}
          <button disabled={loading} className="w-full rounded-lg bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {loading ? "Updating..." : "Update password"}
          </button>
        </form>
      </div>
    </main>
  );
};

export default ResetPassword;
