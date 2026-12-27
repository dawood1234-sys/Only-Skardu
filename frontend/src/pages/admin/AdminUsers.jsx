import { useEffect, useState } from "react";
import { FiTrash2, FiUser, FiShield, FiPlus, FiArrowUp, FiArrowDown } from "react-icons/fi";
import api from "../../api/axios";
import { useAuth } from "../../context/useAuth";

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [success, setSuccess] = useState("");
  const isSuperAdmin = currentUser?.role === "superAdmin";

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.get("/admin/users");
        setUsers(data.users || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load users.");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.delete(`/users/delete-user/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRoleChange = async (user) => {
    const role = user.role === "admin" ? "customer" : "admin";
    setUpdatingId(user._id);
    setError("");
    try {
      const { data } = await api.put(`/admin/users/${user._id}/role`, { role });
      setUsers((prev) => prev.map((item) => item._id === user._id ? data.user : item));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user role.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateAdmin = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const { data } = await api.post("/admin/admins", form);
      setUsers((prev) => [data.user, ...prev]);
      setForm({ name: "", email: "", password: "" });
      setSuccess("Administrator account created.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create administrator.");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Users</h2>

      {isSuperAdmin && (
        <form onSubmit={handleCreateAdmin} className="grid gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 sm:col-span-4">Create administrator</h3>
          <input aria-label="Admin name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-gray-700" />
          <input aria-label="Admin email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-gray-700" />
          <input aria-label="Temporary password" required minLength={8} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Temporary password" className="rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-gray-700" />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            <FiPlus size={16} /> Create admin
          </button>
        </form>
      )}

      {success && <p role="status" className="text-sm text-green-700 dark:text-green-400">{success}</p>}
      {error && (
        <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden transition-colors">
        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 p-6">Loading users...</p>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-gray-400 dark:text-gray-600">
            <FiUser size={32} />
            <p className="text-sm">No users yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-gray-50 dark:border-gray-800/60 last:border-0 hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
                          {u.profile?.url ? (
                            <img src={u.profile.url} alt={u.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-gray-600">
                              <FiUser size={16} />
                            </div>
                          )}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600 dark:text-gray-400">{u.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                          ["admin", "superAdmin"].includes(u.role)
                            ? "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {["admin", "superAdmin"].includes(u.role) && <FiShield size={12} />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {isSuperAdmin && u.role !== "superAdmin" && (
                          <button
                            onClick={() => handleRoleChange(u)}
                            disabled={updatingId === u._id}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            {u.role === "admin" ? <FiArrowDown size={13} /> : <FiArrowUp size={13} />}
                            {u.role === "admin" ? "Revoke admin" : "Grant admin"}
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(u._id)}
                          disabled={!isSuperAdmin || deletingId === u._id || u._id === currentUser?._id || u.role === "superAdmin"}
                          title={!isSuperAdmin ? "Only the Super Admin can delete accounts" : u._id === currentUser?._id ? "You cannot delete your own account" : "Delete user"}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 dark:disabled:hover:text-gray-400"
                          aria-label="Delete user"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
