import React, { useState } from "react";
import { apiRequest, User } from "../api/client";
import { useAuth } from "../context/AuthContext";

export const ProfilePage: React.FC = () => {
  const { user, refreshUser, setLanguage, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [village, setVillage] = useState(user?.village || "");
  const [ward, setWard] = useState(user?.ward || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [preferredLang, setPreferredLang] = useState<"en" | "kn">(user?.preferred_language || "en");
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notifications_enabled ?? true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [deletePw, setDeletePw] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiRequest<{ user: User }>("/api/v1/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName,
          village,
          ward,
          phone: phone || null,
          preferred_language: preferredLang,
          notifications_enabled: notificationsEnabled,
        }),
      });
      setLanguage(preferredLang);
      await refreshUser();
      setMsg("Profile preferences updated.");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await apiRequest("/api/v1/users/data-deletion-request", {
        method: "POST",
        body: JSON.stringify({ password: deletePw }),
      });
      logout();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "680px", padding: "40px 24px", display: "grid", gap: "24px" }}>
      <div className="card">
        <h1 className="font-display" style={{ fontSize: "1.75rem", marginBottom: "16px" }}>Profile & Preferences</h1>
        {msg && <div style={{ padding: "10px", backgroundColor: "var(--status-ok-bg)", color: "var(--status-ok-fg)", borderRadius: "var(--radius-sm)", marginBottom: "12px" }}>{msg}</div>}
        {err && <div style={{ padding: "10px", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)", borderRadius: "var(--radius-sm)", marginBottom: "12px" }}>{err}</div>}
        <form onSubmit={handleSave} style={{ display: "grid", gap: "14px" }}>
          <div>
            <label className="form-label">Full Name</label>
            <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label className="form-label">Village</label>
              <input className="input-field" value={village} onChange={(e) => setVillage(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Ward</label>
              <input className="input-field" value={ward} onChange={(e) => setWard(e.target.value)} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label className="form-label">Phone</label>
              <input className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Preferred Language</label>
              <select className="select-field" value={preferredLang} onChange={(e) => setPreferredLang(e.target.value as "en" | "kn")}>
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>
          </div>
          <label style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input type="checkbox" checked={notificationsEnabled} onChange={(e) => setNotificationsEnabled(e.target.checked)} />
            Receive complaint status notifications
          </label>
          <button type="submit" className="btn btn-primary" style={{ justifySelf: "start" }}>Save Changes</button>
        </form>
      </div>

      {user?.role === "CITIZEN" && (
        <div className="card" style={{ borderColor: "var(--status-err-fg)" }}>
          <h2 className="font-display" style={{ fontSize: "1.3rem", color: "var(--status-err-fg)", marginBottom: "8px" }}>
            DPDP Data Deletion / Anonymization Request
          </h2>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Under the Digital Personal Data Protection (DPDP) Act, you may request anonymization of your personal identifiers and deactivation of your citizen account.
          </p>
          <form onSubmit={handleDeletion} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <input
              type="password"
              className="input-field"
              style={{ maxWidth: "260px" }}
              placeholder="Confirm password"
              value={deletePw}
              onChange={(e) => setDeletePw(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-outline" style={{ borderColor: "var(--status-err-fg)", color: "var(--status-err-fg)" }}>
              Request Account Deletion
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => (
  <div className="container" style={{ maxWidth: "780px", padding: "48px 24px" }}>
    <div className="card">
      <h1 className="font-display" style={{ fontSize: "2rem", marginBottom: "16px" }}>Privacy Policy (DPDP Act Compliance)</h1>
      <p><strong>Effective Date:</strong> Academic Year 2026–27</p>
      <p>
        GRAMSEVA collects only the personal information necessary to register, verify, route, and resolve Gram Panchayat public-service complaints (name, contact email/phone, village/ward, optional GPS coordinates, and optional photo evidence).
      </p>
      <h3>Data Protection & Access Control</h3>
      <ul>
        <li>Uploaded photo evidence is stored with non-guessable UUID tokens and served only to authenticated, authorized users (the submitting citizen, assigned volunteer, or Panchayat officials).</li>
        <li>GPS coordinates are strictly optional and requested only with explicit user permission.</li>
        <li>Citizens may request account anonymization and deletion at any time from their Profile page.</li>
      </ul>
      <h3>Grievance Officer</h3>
      <p>Dept. of AI & ML, Karavali Institute of Technology, Neerumarga, Mangalore – 575029 (support@gramseva.demo.local).</p>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="container" style={{ maxWidth: "780px", padding: "48px 24px" }}>
    <div className="card">
      <h1 className="font-display" style={{ fontSize: "2rem", marginBottom: "16px" }}>Terms of Use</h1>
      <p>
        GRAMSEVA is a digital civic complaint management portal designed for Gram Panchayat public-service issues (water supply, streetlights, sanitation, drainage, roads, and related infrastructure).
      </p>
      <ul>
        <li>Users agree to submit accurate, good-faith civic complaints and refrain from uploading unlawful or unrelated content.</li>
        <li>Volunteers and administrators must handle citizen data confidentially and record honest status updates.</li>
        <li>Records marked as DEMO DATA are synthetic academic demonstration entries.</li>
      </ul>
    </div>
  </div>
);
