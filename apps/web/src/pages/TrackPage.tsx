import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, MapPin, Paperclip, RotateCcw, Search } from "lucide-react";
import { apiRequest, Complaint, getApiBase, getToken } from "../api/client";
import { useAuth } from "../context/AuthContext";

export const TrackPage: React.FC = () => {
  const { t, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [refInput, setRefInput] = useState(searchParams.get("ref") || "");
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [reopenMsg, setReopenMsg] = useState("");

  const fetchByRef = async (ref: string) => {
    if (!ref.trim()) return;
    setLoading(true);
    setError("");
    setComplaint(null);
    try {
      const res = await apiRequest<{ complaint: Complaint }>(`/api/v1/complaints/track/${encodeURIComponent(ref.trim().toUpperCase())}`);
      setComplaint(res.complaint);
    } catch (err: any) {
      setError(err.message || "Complaint not found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get("ref");
    if (initial) {
      fetchByRef(initial);
    }
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(refInput ? { ref: refInput.trim().toUpperCase() } : {});
  };

  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    try {
      const res = await apiRequest<{ complaint: Complaint }>(`/api/v1/complaints/${complaint.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "REOPENED", remarks: reopenReason }),
      });
      setComplaint(res.complaint);
      setReopenReason("");
      setReopenMsg("Complaint reopened and returned to Panchayat review queue.");
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "860px", padding: "40px 24px" }}>
      <h1 className="font-display" style={{ fontSize: "2rem", marginBottom: "8px" }}>{t.navTrack}</h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: "24px" }}>
        Enter a complaint Reference ID to inspect its live status, assigned department, and immutable history.
      </p>

      <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
        <input
          className="input-field"
          placeholder={t.trackPlaceholder}
          value={refInput}
          onChange={(e) => setRefInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" style={{ whiteSpace: "nowrap" }}>
          <Search size={16} />
          {t.trackBtn}
        </button>
      </form>

      <div style={{ marginBottom: "24px", fontSize: "0.85rem", color: "var(--text-muted)" }}>
        Try demo references:{" "}
        {["GS-2026-DEMO01", "GS-2026-DEMO02", "GS-2026-DEMO03", "GS-2026-DEMO04"].map((code) => (
          <button
            key={code}
            type="button"
            className="btn btn-ghost"
            style={{ padding: "2px 8px", fontSize: "0.82rem", textDecoration: "underline" }}
            onClick={() => {
              setRefInput(code);
              setSearchParams({ ref: code });
            }}
          >
            {code}
          </button>
        ))}
      </div>

      {loading && <div className="card">Loading complaint record...</div>}
      {error && (
        <div className="card" style={{ borderColor: "var(--status-err-fg)", color: "var(--status-err-fg)" }}>
          {error}
        </div>
      )}
      {reopenMsg && (
        <div className="card" style={{ borderColor: "var(--status-ok-fg)", color: "var(--status-ok-fg)", marginBottom: "16px" }}>
          {reopenMsg}
        </div>
      )}

      {complaint && (
        <div style={{ display: "grid", gap: "24px" }}>
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "12px" }}>
              <div>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>
                  {complaint.reference_id} {complaint.is_demo && "• DEMO DATA"}
                </span>
                <h2 className="font-display" style={{ fontSize: "1.45rem", marginTop: "4px" }}>{complaint.title}</h2>
              </div>
              <span className={`badge badge-${complaint.status.toLowerCase()}`}>
                {t.statusLabels[complaint.status] || complaint.status}
              </span>
            </div>

            {complaint.description && (
              <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>{complaint.description}</p>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", fontSize: "0.9rem" }}>
              <div>
                <strong style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)" }}>CATEGORY</strong>
                {complaint.category?.name_en || "General"}
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)" }}>DEPARTMENT</strong>
                {complaint.department?.name_en || "Pending Assignment"}
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)" }}>LOCALITY</strong>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <MapPin size={14} /> {complaint.village}
                </span>
              </div>
              <div>
                <strong style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)" }}>PRIORITY</strong>
                {complaint.priority}
              </div>
            </div>

            {complaint.resolution_remarks && (
              <div style={{ marginTop: "16px", padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-ok-bg)", color: "var(--status-ok-fg)" }}>
                <strong>Resolution Remarks:</strong> {complaint.resolution_remarks}
              </div>
            )}
            {complaint.rejection_reason && (
              <div style={{ marginTop: "16px", padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)" }}>
                <strong>Rejection Explanation:</strong> {complaint.rejection_reason}
              </div>
            )}

            {complaint.attachments && complaint.attachments.length > 0 && (
              <div style={{ marginTop: "16px" }}>
                <strong style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "6px" }}>SUBMITTED EVIDENCE</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {complaint.attachments.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                      onClick={async () => {
                        const token = getToken();
                        const res = await fetch(`${getApiBase()}${att.url}`, {
                          headers: token ? { Authorization: `Bearer ${token}` } : {},
                        });
                        if (res.ok) {
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          window.open(url, "_blank", "noopener,noreferrer");
                        }
                      }}
                    >
                      <Paperclip size={14} /> {att.original_filename}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="font-display" style={{ fontSize: "1.25rem", marginBottom: "16px" }}>Status Timeline</h3>
            <div style={{ display: "grid", gap: "16px" }}>
              {(complaint.status_history || []).map((h) => (
                <div key={h.id} style={{ display: "flex", gap: "12px", alignItems: "flex-start", borderLeft: "2px solid var(--brand-primary)", paddingLeft: "14px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <strong>{t.statusLabels[h.to_status] || h.to_status}</strong>
                      <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                        <Clock size={12} /> {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>{h.remarks}</p>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Updated by {h.changed_by}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {user && complaint.status === "RESOLVED" && (
            <form onSubmit={handleReopen} className="card" style={{ display: "grid", gap: "12px" }}>
              <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <RotateCcw size={16} /> Issue Not Resolved? Reopen Complaint
              </h4>
              <textarea
                className="textarea-field"
                rows={2}
                placeholder="Explain why the issue requires further action..."
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                required
                minLength={5}
              />
              <button type="submit" className="btn btn-accent" style={{ justifySelf: "start" }}>
                Reopen Complaint
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
