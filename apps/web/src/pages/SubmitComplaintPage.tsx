import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MapPin, Upload } from "lucide-react";
import { apiRequest, Category, Complaint } from "../api/client";
import { useAuth } from "../context/AuthContext";

export const SubmitComplaintPage: React.FC = () => {
  const { t, language, user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [description, setDescription] = useState("");
  const [village, setVillage] = useState(user?.village || "");
  const [address, setAddress] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<Complaint | null>(null);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>("/api/v1/categories")
      .then((res) => {
        setCategories(res.categories);
        if (res.categories.length > 0) setCategoryId(res.categories[0].id);
      })
      .catch(() => {});
  }, []);

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is not supported by your browser. Please enter address manually.");
      return;
    }
    setGpsStatus("Requesting location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsStatus(`Location captured (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => {
        setGpsStatus("Location permission denied or unavailable. Manual address is sufficient.");
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await apiRequest<{ complaint: Complaint }>("/api/v1/complaints", {
        method: "POST",
        body: JSON.stringify({
          title,
          category_id: categoryId,
          description,
          village,
          address,
          priority,
          latitude,
          longitude,
          idempotency_key: idempotencyKey,
        }),
      });

      if (photo) {
        const formData = new FormData();
        formData.append("file", photo);
        await apiRequest(`/api/v1/complaints/${res.complaint.id}/attachments`, {
          method: "POST",
          body: formData,
        });
      }

      setSubmitted(res.complaint);
    } catch (err: any) {
      setError(err.message || "Failed to submit complaint");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="container" style={{ maxWidth: "620px", padding: "48px 24px" }}>
        <div className="card" style={{ textAlign: "center", padding: "40px 24px" }}>
          <CheckCircle2 size={48} color="#1B4332" style={{ margin: "0 auto 16px" }} />
          <h1 className="font-display" style={{ fontSize: "1.8rem", marginBottom: "8px" }}>
            Complaint Registered Successfully
          </h1>
          <p style={{ color: "var(--text-secondary)", marginBottom: "20px" }}>
            Save your unique Reference ID to track progress at any time.
          </p>
          <div
            style={{
              display: "inline-block",
              padding: "12px 24px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--brand-primary-soft)",
              color: "var(--brand-primary)",
              fontWeight: 700,
              fontSize: "1.35rem",
              letterSpacing: "0.04em",
              marginBottom: "24px",
            }}
          >
            {submitted.reference_id}
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
            <Link to={`/track?ref=${submitted.reference_id}`} className="btn btn-primary">
              Track Complaint
            </Link>
            <Link to="/dashboard" className="btn btn-outline">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: "720px", padding: "40px 24px" }}>
      <h1 className="font-display" style={{ fontSize: "1.95rem", marginBottom: "8px" }}>
        {t.submitComplaintTitle}
      </h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: "24px" }}>
        Provide clear details so your Gram Panchayat volunteer and department official can act quickly.
      </p>

      {error && (
        <div style={{ padding: "12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--status-err-bg)", color: "var(--status-err-fg)", marginBottom: "16px" }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card" style={{ display: "grid", gap: "16px" }}>
        <div>
          <label className="form-label">{t.complaintTitleLabel}</label>
          <input
            className="input-field"
            minLength={5}
            maxLength={180}
            placeholder="e.g. Streetlight not working near Ward 2 Anganwadi"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label className="form-label">{t.categoryLabel}</label>
            <select
              className="select-field"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === "kn" ? c.name_kn : c.name_en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">{t.priorityLabel}</label>
            <select
              className="select-field"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>

        <div>
          <label className="form-label">{t.descriptionLabel}</label>
          <textarea
            className="textarea-field"
            rows={4}
            minLength={15}
            placeholder="Describe the issue, how long it has persisted, and any safety impact..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div>
            <label className="form-label">{t.villageLabel}</label>
            <input
              className="input-field"
              minLength={2}
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="form-label">{t.addressLabel}</label>
            <input
              className="input-field"
              minLength={5}
              placeholder="House/Pole no., nearby landmark"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <button type="button" className="btn btn-outline" onClick={captureGps} style={{ fontSize: "0.88rem" }}>
            <MapPin size={16} />
            {t.gpsCaptureBtn}
          </button>
          {gpsStatus && <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: "6px 0 0" }}>{gpsStatus}</p>}
        </div>

        <div>
          <label className="form-label">{t.photoLabel}</label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 16px",
              border: "1px dashed var(--border-hairline)",
              borderRadius: "var(--radius-sm)",
              cursor: "pointer",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <Upload size={18} color="#1B4332" />
            <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
              {photo ? `${photo.name} (${(photo.size / 1024).toFixed(1)} KB)` : "Choose PNG, JPG, or WebP image (optional)"}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                if (f && f.size > 5 * 1024 * 1024) {
                  setError("Photo must be under 5 MB");
                  return;
                }
                setPhoto(f);
              }}
            />
          </label>
        </div>

        <button type="submit" className="btn btn-accent" disabled={submitting} style={{ justifySelf: "start" }}>
          {submitting ? "Submitting..." : t.submitBtn}
        </button>
      </form>
    </div>
  );
};
