import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiMail } from "react-icons/fi";
import api from "../api/axios";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const { data } = await api.post("/users/reset-password", { email });
      setMessage(data.message || "If the account exists, password reset instructions have been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to request a password reset.");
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reset your password</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Enter your account email and we’ll send reset instructions.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700 dark:bg-green-500/10 dark:text-green-400">{message}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Email address
            <span className="mt-1 flex items-center gap-2 rounded-lg border border-gray-200 px-3 dark:border-gray-700">
              <FiMail className="text-gray-400" />
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full bg-transparent py-2.5 text-sm outline-none" />
            </span>
          </label>
          <button disabled={loading} className="w-full rounded-lg bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      </div>
    </main>
  );
};

export default ForgotPassword;
