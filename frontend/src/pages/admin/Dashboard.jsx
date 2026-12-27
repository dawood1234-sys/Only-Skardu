import { useEffect, useState } from "react";
import { FiUsers, FiBox, FiShield, FiPackage } from "react-icons/fi";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import api from "../../api/axios";
import { useTheme } from "../../context/useTheme";

const CATEGORICAL = ["#f97316", "#2a78d6", "#1baf7a", "#eda100", "#e87ba4", "#a855f7", "#4a3aa7", "#e34948"];
const TODAY = new Date().toISOString().slice(0, 10);
const THIRTY_DAYS_AGO = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const foldToTop = (items, key, max = 7) => {
  if (items.length <= max) return items;
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, max);
  const rest = sorted.slice(max);
  const otherCount = rest.reduce((sum, item) => sum + item.count, 0);
  return [...top, { [key]: "Other", count: otherCount }];
};

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-5 flex items-center gap-4 transition-colors">
    <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
      <Icon size={22} />
    </div>
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  </div>
);

const ChartCard = ({ title, children }) => (
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-5 transition-colors">
    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">{title}</h2>
    {children}
  </div>
);

const ChartTooltip = ({ active, payload, label, nameKey }) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-md px-3 py-2 text-xs">
      <p className="font-semibold text-gray-900 dark:text-gray-100">{label ?? entry.payload[nameKey]}</p>
      <p className="text-gray-500 dark:text-gray-400">{entry.value} {entry.value === 1 ? "item" : "items"}</p>
    </div>
  );
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState(THIRTY_DAYS_AGO);
  const [toDate, setToDate] = useState(TODAY);
  const [trafficPeriod, setTrafficPeriod] = useState("daily");
  const { theme } = useTheme();

  const inkMuted = theme === "dark" ? "#9ca3af" : "#898781";
  const inkSecondary = theme === "dark" ? "#d1d5db" : "#52514e";
  const gridline = theme === "dark" ? "#374151" : "#e1e0d9";
  const surface = theme === "dark" ? "#111827" : "#fcfcfb";

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get("/admin/stats");
        setStats(data.stats);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard stats.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setAnalyticsError("");
      try {
        const end = new Date(`${toDate}T00:00:00`);
        end.setDate(end.getDate() + 1);
        const { data } = await api.get("/analytics", {
          params: {
            from: new Date(`${fromDate}T00:00:00`).toISOString(),
            to: end.toISOString(),
          },
        });
        setAnalytics(data.analytics);
      } catch (err) {
        setAnalyticsError(err.response?.data?.message || "Failed to load analytics.");
      }
    };
    if (fromDate && toDate && fromDate <= toDate) fetchAnalytics();
  }, [fromDate, toDate]);
  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  if (loading) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">Loading dashboard...</p>;
  }

  if (error) {
    return (
      <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg px-4 py-3 max-w-md">
        {error}
      </div>
    );
  }

  const usersByRole = foldToTop(stats.usersByRole, "role");
  const productsByCategory = foldToTop(stats.productsByCategory, "category");
  const trafficData = analytics?.[`${trafficPeriod}Traffic`] || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiUsers} label="Total Users" value={stats.totalUsers} />
        <StatCard icon={FiShield} label="Admins" value={stats.totalAdmins} />
        <StatCard icon={FiBox} label="Total Products" value={stats.totalProducts} />
        <StatCard icon={FiPackage} label="Total Stock" value={stats.totalStock} />
      </div>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Store analytics</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Recorded storefront visits and paid orders.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="text-xs text-gray-500 dark:text-gray-400">Traffic
              <select value={trafficPeriod} onChange={(event) => setTrafficPeriod(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <label className="text-xs text-gray-500 dark:text-gray-400">From
              <input type="date" value={fromDate} max={toDate} onChange={(event) => setFromDate(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
            </label>
            <label className="text-xs text-gray-500 dark:text-gray-400">To
              <input type="date" value={toDate} min={fromDate} max={TODAY} onChange={(event) => setToDate(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
            </label>
          </div>
        </div>
        {(analyticsError || invalidDateRange) && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{analyticsError || "Choose a valid date range."}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard icon={FiUsers} label="Total visitors" value={analytics?.totalVisitors ?? "—"} />
          <StatCard icon={FiUsers} label="Unique visitors" value={analytics?.uniqueVisitors ?? "—"} />
          <StatCard icon={FiBox} label="Page views" value={analytics?.totalPageViews ?? "—"} />
          <StatCard icon={FiPackage} label="Paid orders" value={analytics?.totalOrders ?? "—"} />
          <StatCard icon={FiShield} label="Sales" value={analytics ? `$${analytics.totalSales.toFixed(2)}` : "—"} />
        </div>
        {analytics && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title={`${trafficPeriod[0].toUpperCase()}${trafficPeriod.slice(1)} visitors and page views`}>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trafficData}>
                  <CartesianGrid vertical={false} stroke={gridline} />
                  <XAxis dataKey="date" tick={{ fill: inkMuted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: gridline }} />
                  <YAxis allowDecimals={false} tick={{ fill: inkMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="visitors" name="Visits" stroke="#eab308" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="uniqueVisitors" name="Unique visitors" stroke="#ca8a04" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pageViews" name="Page views" stroke="#27272a" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Daily sales performance">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={analytics.salesPerformance}>
                  <CartesianGrid vertical={false} stroke={gridline} />
                  <XAxis dataKey="_id" tick={{ fill: inkMuted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: gridline }} />
                  <YAxis tick={{ fill: inkMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="sales" name="Sales ($)" fill="#eab308" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="orders" name="Orders" fill="#27272a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Most visited pages">
              {analytics.popularPages.length ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={analytics.popularPages} layout="vertical" margin={{ left: 18 }}>
                    <CartesianGrid horizontal={false} stroke={gridline} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: inkMuted, fontSize: 11 }} />
                    <YAxis type="category" dataKey="_id" width={120} tick={{ fill: inkMuted, fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="views" name="Views" fill="#eab308" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-gray-500">No recorded visits in this date range.</p>}
            </ChartCard>
            <ChartCard title="Most viewed products">
              {analytics.productViews.length ? (
                <ul className="space-y-3">
                  {analytics.productViews.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-gray-700 dark:text-gray-300">{item.title || "Product no longer available"}</span>
                      <span className="shrink-0 font-semibold text-gray-900 dark:text-gray-100">{item.views} views</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-gray-500">No product views in this date range.</p>}
            </ChartCard>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Products by category">
          {productsByCategory.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No products yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={productsByCategory} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid vertical={false} stroke={gridline} />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: inkMuted, fontSize: 12 }}
                    axisLine={{ stroke: gridline }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: inkMuted, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip content={<ChartTooltip nameKey="category" />} cursor={{ fill: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)" }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {productsByCategory.map((entry, index) => (
                      <Cell key={entry.category} fill={CATEGORICAL[index % CATEGORICAL.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
                {productsByCategory.map((entry, index) => (
                  <li key={entry.category} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORICAL[index % CATEGORICAL.length] }}
                    />
                    {entry.category}: <span className="font-medium text-gray-900 dark:text-gray-100">{entry.count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ChartCard>

        <ChartCard title="Users by role">
          {usersByRole.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No users yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={usersByRole}
                    dataKey="count"
                    nameKey="role"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={usersByRole.length > 1 ? 3 : 0}
                    stroke={surface}
                    strokeWidth={2}
                  >
                    {usersByRole.map((entry, index) => (
                      <Cell key={entry.role} fill={CATEGORICAL[index % CATEGORICAL.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip nameKey="role" />} />
                  <Legend
                    verticalAlign="bottom"
                    formatter={(value) => <span style={{ color: inkSecondary, fontSize: 12 }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </>
          )}
        </ChartCard>
      </div>
    </div>
  );
};

export default Dashboard;
