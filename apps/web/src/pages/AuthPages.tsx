import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiRequest, User } from "../api/client";
import { useAuth } from "../context/AuthContext";

export const LoginPage: React.FC = () => {
  const { t, loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: User }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      loginWithToken(res.access_token, res.user);
      if (res.user.role === "VOLUNTEER") navigate("/volunteer");
      else if (res.user.role === "PANCHAYAT_ADMIN" || res.user.role === "SUPER_ADMIN" || res.user.role === "DEPARTMENT_OFFICIAL") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email: string) => {
    setIdentifier(email);
    setPassword("GramSeva@2026");
  };

  return (
    <div className="container" style={{ maxWidth: "480px", padding: "48px 24px" }}>
      <div className="card">
        <h1 className="font-display" style={{ fontSize: "1.75rem", marginBottom: "8px" }}>{t.loginTitle}</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: "24px" }}>
          Access your citizen, volunteer, official, or administrator workspace.
        </p>

        {error && (
          <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)", marginBottom: "16px", fontSize: "0.9rem" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "16px" }}>
          <div>
            <label className="form-label" htmlFor="login-id">{t.emailLabel}</label>
            <input id="login-id" className="input-field" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          </div>
          <div>
            <label className="form-label" htmlFor="login-pw">{t.passwordLabel}</label>
            <input id="login-pw" type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Signing in..." : t.navLogin}
          </button>
        </form>

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px", fontSize: "0.88rem" }}>
          <Link to="/forgot-password" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>Forgot password?</Link>
          <Link to="/register" style={{ color: "var(--brand-accent)", fontWeight: 600 }}>Create account</Link>
        </div>

        <div style={{ marginTop: "24px", paddingTop: "16px", borderTop: "1px solid var(--border-hairline)" }}>
          <p style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>
            Academic Demo Accounts (Password: GramSeva@2026)
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {[
              { label: "Citizen", email: "citizen@gramseva.demo" },
              { label: "Volunteer", email: "volunteer@gramseva.demo" },
              { label: "Official", email: "official.water@gramseva.demo" },
              { label: "Admin", email: "admin@gramseva.demo" },
            ].map((d) => (
              <button
                key={d.email}
                type="button"
                className="btn btn-outline"
                style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                onClick={() => fillDemo(d.email)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t, loginWithToken } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState("");
  const [ward, setWard] = useState("");
  const [password, setPassword] = useState("");
  const [requestedRole, setRequestedRole] = useState(
    searchParams.get("role") === "VOLUNTEER" ? "VOLUNTEER" : "CITIZEN"
  );
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest<{ access_token: string; user: User; volunteer_pending: boolean }>(
        "/api/v1/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            full_name: fullName,
            email,
            phone: phone || null,
            village,
            ward,
            password,
            requested_role: requestedRole,
            consent_accepted: consent,
          }),
        }
      );
      loginWithToken(res.access_token, res.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "540px", padding: "48px 24px" }}>
      <div className="card">
        <h1 className="font-display" style={{ fontSize: "1.75rem", marginBottom: "8px" }}>{t.registerTitle}</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: "24px" }}>
          Register to submit complaints or apply as a Gram Panchayat Volunteer (requires admin approval).
        </p>

        {error && (
          <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)", marginBottom: "16px", fontSize: "0.9rem" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "16px" }}>
          <div>
            <label className="form-label">{t.fullNameLabel}</label>
            <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label className="form-label">Email</label>
              <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="form-label">Phone (Optional)</label>
              <input className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label className="form-label">{t.villageLabel}</label>
              <input className="input-field" value={village} onChange={(e) => setVillage(e.target.value)} required />
            </div>
            <div>
              <label className="form-label">{t.wardLabel}</label>
              <input className="input-field" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="e.g. Ward 2" />
            </div>
          </div>
          <div>
            <label className="form-label">Account Type</label>
            <select className="select-field" value={requestedRole} onChange={(e) => setRequestedRole(e.target.value)}>
              <option value="CITIZEN">Citizen</option>
              <option value="VOLUNTEER">Apply as Gram Panchayat Volunteer (Admin Approval Required)</option>
            </select>
          </div>
          <div>
            <label className="form-label">{t.passwordLabel} (min 8 chars)</label>
            <input type="password" className="input-field" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: "4px" }} />
            <span>
              I accept the <Link to="/privacy" style={{ color: "var(--brand-primary)", textDecoration: "underline" }}>Privacy Policy</Link> and consent to GramSeva processing my complaint data under the DPDP framework.
            </span>
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Creating Account..." : t.navRegister}
          </button>
        </form>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await apiRequest<{ message: string; demo_reset_token?: string }>("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(res.message + (res.demo_reset_token ? ` (Demo token: ${res.demo_reset_token})` : ""));
      if (res.demo_reset_token) setToken(res.demo_reset_token);
      setStep("reset");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, new_password: newPassword }),
      });
      setMessage(res.message);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "460px", padding: "48px 24px" }}>
      <div className="card">
        <h1 className="font-display" style={{ fontSize: "1.6rem", marginBottom: "12px" }}>Reset Password</h1>
        {message && <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-ok-bg)", color: "var(--status-ok-fg)", marginBottom: "16px", fontSize: "0.9rem" }}>{message}</div>}
        {error && <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)", marginBottom: "16px", fontSize: "0.9rem" }}>{error}</div>}

        {step === "request" ? (
          <form onSubmit={handleRequest} style={{ display: "grid", gap: "16px" }}>
            <div>
              <label className="form-label">Registered Email</label>
              <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Send Reset Token</button>
          </form>
        ) : (
          <form onSubmit={handleReset} style={{ display: "grid", gap: "16px" }}>
            <div>
              <label className="form-label">Reset Token</label>
              <input className="input-field" value={token} onChange={(e) => setToken(e.target.value)} required />
            </div>
            <div>
              <label className="form-label">New Password (min 8 chars)</label>
              <input type="password" className="input-field" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Update Password</button>
          </form>
        )}
      </div>
    </div>
  );
};
