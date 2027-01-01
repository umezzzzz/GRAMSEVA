import React, { useEffect, useState } from "react";
import { apiRequest, Complaint, Department } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface OfficialItem {
  id: number;
  user_id: number;
  full_name: string;
  department_id: number;
  department_name: string;
  designation: string;
}

export const VolunteerPortalPage: React.FC = () => {
  const { t } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [officials, setOfficials] = useState<OfficialItem[]>([]);
  const [scope, setScope] = useState<"all" | "queue" | "mine">("all");
  const [selected, setSelected] = useState<Complaint | null>(null);

  const [deptId, setDeptId] = useState<string>("");
  const [officialId, setOfficialId] = useState<string>("");
  const [priority, setPriority] = useState("MEDIUM");
  const [status, setStatus] = useState("UNDER_REVIEW");
  const [remarks, setRemarks] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadData = async () => {
    const [cRes, dRes, oRes] = await Promise.all([
      apiRequest<{ complaints: Complaint[] }>(`/api/v1/complaints?scope=${scope}`),
      apiRequest<{ departments: Department[] }>("/api/v1/departments"),
      apiRequest<{ officials: OfficialItem[] }>("/api/v1/officials"),
    ]);
    setComplaints(cRes.complaints);
    setDepartments(dRes.departments);
    setOfficials(oRes.officials);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [scope]);

  const openComplaint = async (id: number) => {
    const res = await apiRequest<{ complaint: Complaint }>(`/api/v1/complaints/${id}`);
    setSelected(res.complaint);
    setPriority(res.complaint.priority);
    setDeptId(res.complaint.department?.id ? String(res.complaint.department.id) : "");
    setStatus(res.complaint.status === "SUBMITTED" ? "UNDER_REVIEW" : res.complaint.status);
    setFeedback("");
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFeedback("");
    try {
      const res = await apiRequest<{ complaint: Complaint }>(`/api/v1/complaints/${selected.id}/assign`, {
        method: "POST",
        body: JSON.stringify({
          department_id: deptId ? Number(deptId) : null,
          official_id: officialId ? Number(officialId) : null,
          priority,
          notes: remarks || "Forwarded by Gram Panchayat volunteer.",
        }),
      });
      setSelected(res.complaint);
      setFeedback("Complaint forwarded & assigned.");
      loadData();
    } catch (err: any) {
      setFeedback(err.message);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selected) return;
    setFeedback("");
    try {
      const res = await apiRequest<{ complaint: Complaint }>(`/api/v1/complaints/${selected.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, remarks: remarks || `Updated by volunteer to ${status}` }),
      });
      setSelected(res.complaint);
      setFeedback("Status updated.");
      loadData();
    } catch (err: any) {
      setFeedback(err.message);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !internalNote.trim()) return;
    await apiRequest(`/api/v1/complaints/${selected.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: internalNote, is_internal: true }),
    });
    setInternalNote("");
    openComplaint(selected.id);
  };

  return (
    <div className="container" style={{ padding: "40px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "24px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "1.95rem" }}>Gram Panchayat Volunteer Portal</h1>
          <p style={{ color: "var(--text-secondary)", margin: "4px 0 0" }}>
            Review submitted ward issues, verify field conditions, set priority, and forward to Panchayat departments.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          {(["all", "queue", "mine"] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`btn ${scope === s ? "btn-primary" : "btn-outline"}`}
              style={{ padding: "8px 14px", fontSize: "0.85rem" }}
              onClick={() => setScope(s)}
            >
              {s === "all" ? "All Accessible" : s === "queue" ? "Pending Queue" : "Assigned to Me"}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start" }}>
        <div className="card" style={{ display: "grid", gap: "12px" }}>
          <h2 className="font-display" style={{ fontSize: "1.25rem" }}>Complaints ({complaints.length})</h2>
          {complaints.map((c) => (
            <div
              key={c.id}
              onClick={() => openComplaint(c.id)}
              style={{
                padding: "14px",
                borderRadius: "var(--radius-sm)",
                border: selected?.id === c.id ? "2px solid var(--brand-primary)" : "1px solid var(--border-hairline)",
                cursor: "pointer",
                backgroundColor: selected?.id === c.id ? "var(--brand-primary-soft)" : "#FFFFFF",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)" }}>{c.reference_id}</span>
                <span className={`badge badge-${c.status.toLowerCase()}`}>{t.statusLabels[c.status] || c.status}</span>
              </div>
              <div style={{ fontWeight: 600, marginTop: "4px" }}>{c.title}</div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                {c.village} • Priority: {c.priority}
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          {!selected ? (
            <p style={{ color: "var(--text-muted)" }}>Select a complaint from the list to inspect details, add internal notes, or forward to a department.</p>
          ) : (
            <div style={{ display: "grid", gap: "16px" }}>
              <div>
                <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-muted)" }}>{selected.reference_id}</span>
                <h2 className="font-display" style={{ fontSize: "1.4rem", marginTop: "4px" }}>{selected.title}</h2>
                <p style={{ color: "var(--text-secondary)", margin: "8px 0 0" }}>{selected.description}</p>
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "8px" }}>
                  Location: {selected.address}, {selected.village}
                </div>
              </div>

              {feedback && (
                <div style={{ padding: "10px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary)", fontSize: "0.9rem" }}>
                  {feedback}
                </div>
              )}

              <form onSubmit={handleAssign} style={{ display: "grid", gap: "12px", paddingTop: "12px", borderTop: "1px solid var(--border-hairline)" }}>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>Forward & Prioritize</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label className="form-label">Department</label>
                    <select className="select-field" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name_en}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Recommend Official</label>
                    <select className="select-field" value={officialId} onChange={(e) => setOfficialId(e.target.value)}>
                      <option value="">Unassigned</option>
                      {officials.map((o) => (
                        <option key={o.user_id} value={o.user_id}>{o.full_name} ({o.department_name})</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label className="form-label">Priority</label>
                    <select className="select-field" value={priority} onChange={(e) => setPriority(e.target.value)}>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Permitted Status</label>
                    <select className="select-field" value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="IN_PROGRESS">In Progress</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label">Field Verification / Remarks</label>
                  <input className="input-field" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Notes for department or status log" />
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button type="submit" className="btn btn-primary">Forward / Assign</button>
                  <button type="button" className="btn btn-outline" onClick={handleStatusUpdate}>Update Status Only</button>
                </div>
              </form>

              <form onSubmit={handleAddInternalNote} style={{ display: "grid", gap: "8px", paddingTop: "12px", borderTop: "1px solid var(--border-hairline)" }}>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>Internal Staff Notes</h3>
                {(selected.comments || []).map((cm) => (
                  <div key={cm.id} style={{ padding: "8px 10px", backgroundColor: "var(--bg-surface)", borderRadius: "var(--radius-sm)", fontSize: "0.85rem" }}>
                    <strong>{cm.author_name}</strong> {cm.is_internal && <span style={{ color: "var(--brand-accent)", fontWeight: 700 }}>[INTERNAL]</span>}: {cm.body}
                  </div>
                ))}
                <div style={{ display: "flex", gap: "8px" }}>
                  <input className="input-field" placeholder="Add internal verification note..." value={internalNote} onChange={(e) => setInternalNote(e.target.value)} />
                  <button type="submit" className="btn btn-outline">Add Note</button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
