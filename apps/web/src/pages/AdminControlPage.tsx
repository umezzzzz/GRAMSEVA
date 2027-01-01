import React, { useEffect, useState } from "react";
import { apiRequest, Complaint, DashboardStats, Department, User } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface VolunteerItem {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  village: string;
  assigned_ward: string;
  approval_status: string;
  responsibilities: string;
  is_active: boolean;
}

export const AdminControlPage: React.FC = () => {
  const { user, t } = useAuth();
  const isAdmin = user?.role === "PANCHAYAT_ADMIN" || user?.role === "SUPER_ADMIN";
  const [tab, setTab] = useState<"overview" | "complaints" | "volunteers" | "departments" | "users">("overview");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeComplaint, setActiveComplaint] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState("IN_PROGRESS");
  const [remarks, setRemarks] = useState("");
  const [assignDeptId, setAssignDeptId] = useState("");
  const [feedback, setFeedback] = useState("");

  // New department form
  const [deptCode, setDeptCode] = useState("");
  const [deptNameEn, setDeptNameEn] = useState("");
  const [deptNameKn, setDeptNameKn] = useState("");

  const loadAll = async () => {
    const [dStats, cList, deptList] = await Promise.all([
      apiRequest<DashboardStats>("/api/v1/admin/dashboard"),
      apiRequest<{ complaints: Complaint[] }>(
        `/api/v1/complaints?${new URLSearchParams({
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search ? { search } : {}),
        }).toString()}`
      ),
      apiRequest<{ departments: Department[] }>("/api/v1/departments"),
    ]);
    setStats(dStats);
    setComplaints(cList.complaints);
    setDepartments(deptList.departments);

    if (isAdmin) {
      const [vList, uList] = await Promise.all([
        apiRequest<{ volunteers: VolunteerItem[] }>("/api/v1/volunteers"),
        apiRequest<{ users: User[] }>("/api/v1/admin/users"),
      ]);
      setVolunteers(vList.volunteers);
      setUsers(uList.users);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, [statusFilter]);

  const handleComplaintUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComplaint) return;
    setFeedback("");
    try {
      if (assignDeptId) {
        await apiRequest(`/api/v1/complaints/${activeComplaint.id}/assign`, {
          method: "POST",
          body: JSON.stringify({ department_id: Number(assignDeptId), notes: remarks || "Assigned by Admin" }),
        });
      }
      if (newStatus !== activeComplaint.status) {
        await apiRequest(`/api/v1/complaints/${activeComplaint.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus, remarks }),
        });
      }
      setFeedback("Complaint record updated.");
      setActiveComplaint(null);
      setRemarks("");
      loadAll();
    } catch (err: any) {
      setFeedback(err.message);
    }
  };

  const updateVolunteerApproval = async (id: number, approval_status: string) => {
    await apiRequest(`/api/v1/volunteers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ approval_status }),
    });
    loadAll();
  };

  const toggleUserActive = async (u: User) => {
    await apiRequest(`/api/v1/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    loadAll();
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/api/v1/departments", {
      method: "POST",
      body: JSON.stringify({ code: deptCode, name_en: deptNameEn, name_kn: deptNameKn || deptNameEn }),
    });
    setDeptCode("");
    setDeptNameEn("");
    setDeptNameKn("");
    loadAll();
  };

  const maxCatCount = Math.max(1, ...(stats?.by_category.map((c) => c.count) || [1]));

  return (
    <div className="container" style={{ padding: "40px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "24px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "2rem" }}>Administration Control Centre</h1>
          <p style={{ color: "var(--text-secondary)", margin: "4px 0 0" }}>
            Live database metrics, complaint resolution, volunteer governance, and department management.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {(["overview", "complaints", ...(isAdmin ? ["volunteers", "departments", "users"] : [])] as const).map((tb) => (
            <button
              key={tb}
              type="button"
              className={`btn ${tab === tb ? "btn-primary" : "btn-outline"}`}
              style={{ padding: "8px 14px", fontSize: "0.85rem", textTransform: "capitalize" }}
              onClick={() => setTab(tb as any)}
            >
              {tb}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary)", marginBottom: "16px" }}>
          {feedback}
        </div>
      )}

      {tab === "overview" && stats && (
        <div style={{ display: "grid", gap: "24px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px" }}>
            {[
              { label: "Total", value: stats.summary.total },
              { label: "Pending", value: stats.summary.pending },
              { label: "Assigned", value: stats.summary.assigned },
              { label: "In Progress", value: stats.summary.in_progress },
              { label: "Resolved", value: stats.summary.resolved },
              { label: "Reopened", value: stats.summary.reopened },
            ].map((k) => (
              <div key={k.label} className="card" style={{ padding: "16px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>{k.label}</div>
                <div className="font-display" style={{ fontSize: "1.8rem", fontWeight: 700 }}>{k.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px" }}>
            <div className="card">
              <h2 className="font-display" style={{ fontSize: "1.25rem", marginBottom: "16px" }}>Category Distribution</h2>
              <div style={{ display: "grid", gap: "12px" }}>
                {stats.by_category.map((c) => (
                  <div key={c.name_en}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: "4px" }}>
                      <span>{c.name_en}</span>
                      <strong>{c.count}</strong>
                    </div>
                    <div style={{ height: "8px", backgroundColor: "var(--bg-muted)", borderRadius: "4px", overflow: "hidden" }}>
                      <div style={{ width: `${(c.count / maxCatCount) * 100}%`, height: "100%", backgroundColor: "var(--brand-primary)" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 className="font-display" style={{ fontSize: "1.25rem", marginBottom: "16px" }}>Department Distribution</h2>
              <div style={{ display: "grid", gap: "10px" }}>
                {stats.by_department.map((d) => (
                  <div key={d.department} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border-hairline)" }}>
                    <span>{d.department}</span>
                    <strong>{d.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "complaints" && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
            <h2 className="font-display" style={{ fontSize: "1.3rem" }}>All Complaints</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <input className="input-field" placeholder="Search ref, title, village" value={search} onChange={(e) => setSearch(e.target.value)} />
              <button type="button" className="btn btn-outline" onClick={() => loadAll()}>Search</button>
              <select className="select-field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
                <option value="REOPENED">Reopened</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
            {complaints.map((c) => (
              <div key={c.id} style={{ padding: "14px", border: "1px solid var(--border-hairline)", borderRadius: "var(--radius-sm)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)" }}>
                    {c.reference_id} • {c.village} • {c.priority}
                  </div>
                  <div style={{ fontWeight: 600 }}>{c.title}</div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    Dept: {c.department?.name_en || "Unassigned"} • Official: {c.assigned_official_name || "Unassigned"}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span className={`badge badge-${c.status.toLowerCase()}`}>{t.statusLabels[c.status] || c.status}</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                    onClick={() => {
                      setActiveComplaint(c);
                      setNewStatus(c.status);
                      setAssignDeptId(c.department?.id ? String(c.department.id) : "");
                    }}
                  >
                    Manage
                  </button>
                </div>
              </div>
            ))}
          </div>

          {activeComplaint && (
            <form onSubmit={handleComplaintUpdate} style={{ marginTop: "24px", paddingTop: "20px", borderTop: "2px solid var(--brand-primary)", display: "grid", gap: "12px" }}>
              <h3 className="font-display" style={{ fontSize: "1.2rem" }}>Manage {activeComplaint.reference_id}</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label className="form-label">Department</label>
                  <select className="select-field" value={assignDeptId} onChange={(e) => setAssignDeptId(e.target.value)}>
                    <option value="">Keep Current</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name_en}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Update Status</label>
                  <select className="select-field" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="ASSIGNED">Assigned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Remarks / Resolution or Rejection Explanation</label>
                <textarea className="textarea-field" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} required={newStatus === "REJECTED"} />
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" className="btn btn-primary">Save Update</button>
                <button type="button" className="btn btn-ghost" onClick={() => setActiveComplaint(null)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {tab === "volunteers" && isAdmin && (
        <div className="card">
          <h2 className="font-display" style={{ fontSize: "1.3rem", marginBottom: "16px" }}>Volunteer Management</h2>
          <div style={{ display: "grid", gap: "10px" }}>
            {volunteers.map((v) => (
              <div key={v.id} style={{ padding: "14px", border: "1px solid var(--border-hairline)", borderRadius: "var(--radius-sm)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                <div>
                  <strong>{v.full_name}</strong> ({v.email})
                  <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                    Ward: {v.assigned_ward} • Status: <strong>{v.approval_status}</strong> • Active: {v.is_active ? "Yes" : "No"}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {v.approval_status !== "APPROVED" && (
                    <button type="button" className="btn btn-primary" style={{ padding: "6px 12px", fontSize: "0.82rem" }} onClick={() => updateVolunteerApproval(v.id, "APPROVED")}>
                      Approve
                    </button>
                  )}
                  {v.approval_status === "PENDING" && (
                    <button type="button" className="btn btn-outline" style={{ padding: "6px 12px", fontSize: "0.82rem" }} onClick={() => updateVolunteerApproval(v.id, "REJECTED")}>
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "departments" && isAdmin && (
        <div style={{ display: "grid", gap: "24px" }}>
          <form onSubmit={handleCreateDept} className="card" style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
            <h2 className="font-display" style={{ fontSize: "1.25rem" }}>Create Department</h2>
            <input className="input-field" placeholder="Code (e.g. HEALTH)" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} required />
            <input className="input-field" placeholder="English Name" value={deptNameEn} onChange={(e) => setDeptNameEn(e.target.value)} required />
            <input className="input-field" placeholder="Kannada Name (Optional)" value={deptNameKn} onChange={(e) => setDeptNameKn(e.target.value)} />
            <button type="submit" className="btn btn-primary" style={{ justifySelf: "start" }}>Add Department</button>
          </form>

          <div className="card" style={{ display: "grid", gap: "10px" }}>
            <h2 className="font-display" style={{ fontSize: "1.25rem" }}>Active Departments</h2>
            {departments.map((d) => (
              <div key={d.id} style={{ padding: "12px", border: "1px solid var(--border-hairline)", borderRadius: "var(--radius-sm)" }}>
                <strong>{d.code} — {d.name_en}</strong> ({d.name_kn})
                <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>{d.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "users" && isAdmin && (
        <div className="card">
          <h2 className="font-display" style={{ fontSize: "1.3rem", marginBottom: "16px" }}>User Accounts</h2>
          <div style={{ display: "grid", gap: "10px" }}>
            {users.map((u) => (
              <div key={u.id} style={{ padding: "12px", border: "1px solid var(--border-hairline)", borderRadius: "var(--radius-sm)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <strong>{u.full_name}</strong> ({u.email})
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    Role: {u.role} • Village: {u.village || "—"} • {u.is_active ? "Active" : "Deactivated"}
                  </div>
                </div>
                <button type="button" className="btn btn-outline" style={{ padding: "6px 12px", fontSize: "0.82rem" }} onClick={() => toggleUserActive(u)}>
                  {u.is_active ? "Deactivate" : "Activate"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
