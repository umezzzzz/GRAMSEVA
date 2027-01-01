import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Plus, Search } from "lucide-react";
import { apiRequest, Complaint, DashboardStats } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const CitizenDashboardPage: React.FC = () => {
  const { user, t } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);

      const [dashRes, listRes, notifRes] = await Promise.all([
        apiRequest<DashboardStats>("/api/v1/admin/dashboard"),
        apiRequest<{ complaints: Complaint[] }>(`/api/v1/complaints?${params.toString()}`),
        apiRequest<{ notifications: NotificationItem[] }>("/api/v1/notifications"),
      ]);
      setStats(dashRes);
      setComplaints(listRes.complaints);
      setNotifications(notifRes.notifications);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const markRead = async (id: number) => {
    await apiRequest(`/api/v1/notifications/${id}/read`, { method: "PATCH" }).catch(() => {});
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  return (
    <div className="container" style={{ padding: "40px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "24px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "1.95rem" }}>
            Welcome, {user?.full_name}
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: "4px 0 0" }}>
            {user?.village || "Gram Panchayat"} • Role: {user?.role}
          </p>
        </div>
        <Link to="/submit" className="btn btn-accent">
          <Plus size={18} />
          {t.ctaRegister}
        </Link>
      </div>

      {/* Real Database Counts */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "16px",
            marginBottom: "32px",
          }}
        >
          {[
            { label: "Total Submitted", value: stats.summary.total, accent: "#1B4332" },
            { label: "Pending Review", value: stats.summary.pending, accent: "#92400E" },
            { label: "In Progress", value: stats.summary.in_progress + stats.summary.assigned, accent: "#1E5B70" },
            { label: "Resolved", value: stats.summary.resolved, accent: "#1B4332" },
          ].map((k, idx) => (
            <div key={idx} className="card" style={{ borderTop: `3px solid ${k.accent}` }}>
              <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>{k.label}</div>
              <div className="font-display" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "4px" }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="dashboard-grid">
        {/* Complaints List */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
            <h2 className="font-display" style={{ fontSize: "1.35rem" }}>Your Complaints</h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadData();
                }}
                style={{ display: "flex", gap: "6px" }}
              >
                <input
                  className="input-field"
                  style={{ width: "200px" }}
                  placeholder="Search reference or title"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-outline" style={{ padding: "8px 12px" }}>
                  <Search size={16} />
                </button>
              </form>
              <select
                className="select-field"
                style={{ width: "160px" }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REOPENED">Reopened</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading complaints...</p>
          ) : complaints.length === 0 ? (
            <div style={{ padding: "32px 0", textAlign: "center", color: "var(--text-muted)" }}>
              No complaints found. <Link to="/submit" style={{ color: "var(--brand-accent)", fontWeight: 600 }}>Register your first complaint</Link>.
            </div>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {complaints.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "16px",
                    border: "1px solid var(--border-hairline)",
                    borderRadius: "var(--radius-sm)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)" }}>
                      {c.reference_id} • {c.category?.name_en} • {c.village}
                    </div>
                    <div style={{ fontWeight: 600, marginTop: "2px" }}>{c.title}</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                      {new Date(c.created_at).toLocaleDateString()} • Dept: {c.department?.name_en || "Pending"}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span className={`badge badge-${c.status.toLowerCase()}`}>
                      {t.statusLabels[c.status] || c.status}
                    </span>
                    <Link to={`/track?ref=${c.reference_id}`} className="btn btn-outline" style={{ padding: "6px 12px", fontSize: "0.82rem" }}>
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="card">
          <h2 className="font-display" style={{ fontSize: "1.25rem", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Bell size={18} /> Notifications
          </h2>
          {notifications.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>No notifications yet.</p>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: n.is_read ? "var(--bg-surface)" : "var(--brand-primary-soft)",
                    border: "1px solid var(--border-hairline)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{n.title}</div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "2px" }}>{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
