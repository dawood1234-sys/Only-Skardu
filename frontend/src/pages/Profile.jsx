import { useState } from "react";
import { Link } from "react-router-dom";
import { FiUser, FiMail, FiPackage, FiShield, FiArrowLeft } from "react-icons/fi";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/useAuth";
import api from "../api/axios";

const Profile = () => {
  const { user, login } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const { data } = await api.put(`/users/update-user/${user._id}`, { name });
      login(data.user);
      setSuccess("Your profile has been updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-brand-600 dark:hover:text-brand-400 mb-6">
            <FiArrowLeft size={16} /> Back to home
          </Link>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm dark:shadow-black/30 border border-gray-100 dark:border-gray-800 p-8">
            <div className="flex flex-col items-center text-center mb-6">
              {user?.profile?.url ? (
                <img
                  src={user.profile.url}
                  alt={user.name}
                  className="w-20 h-20 rounded-full object-cover mb-4 ring-4 ring-brand-50 dark:ring-brand-500/10"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
                  <FiUser className="text-gray-400" size={28} />
                </div>
              )}
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{user?.name}</h1>
              {["admin", "superAdmin"].includes(user?.role) && (
                <span className="mt-2 inline-flex items-center gap-1 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-semibold px-2.5 py-1 rounded-full">
                  <FiShield size={12} /> {user.role === "superAdmin" ? "Super Admin" : "Admin"}
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              {success && <p role="status" className="text-sm text-green-700 dark:text-green-400">{success}</p>}
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Full name
                <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
              </label>
              <div className="flex items-center gap-3 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3">
                <FiMail className="text-gray-400 shrink-0" size={18} />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Email address</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user?.email}</p>
                </div>
              </div>
              <button type="submit" disabled={saving || name.trim() === user?.name} className="w-full rounded-lg bg-brand-600 py-2.5 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50">
                {saving ? "Saving..." : "Save profile"}
              </button>
            </form>

            <Link
              to="/orders"
              className="mt-6 w-full inline-flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold py-2.5 rounded-lg hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <FiPackage size={16} /> View my orders
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Profile;
