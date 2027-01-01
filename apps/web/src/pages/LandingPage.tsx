import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Droplets,
  Lightbulb,
  Recycle,
  Search,
  ShieldCheck,
  Users,
  Waves,
  Waypoints,
} from "lucide-react";
import { apiRequest, Category } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { HeroVisual } from "../components/HeroVisual";

gsap.registerPlugin(ScrollTrigger);

const iconMap: Record<string, React.ReactNode> = {
  droplets: <Droplets size={22} />,
  lightbulb: <Lightbulb size={22} />,
  recycle: <Recycle size={22} />,
  waves: <Waves size={22} />,
  road: <Waypoints size={22} />,
  building: <Building2 size={22} />,
};

export const LandingPage: React.FC = () => {
  const { t, language, user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [quickRef, setQuickRef] = useState("");
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>("/api/v1/categories")
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".reveal-section").forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        });
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickRef.trim()) {
      navigate(`/track?ref=${encodeURIComponent(quickRef.trim().toUpperCase())}`);
    } else {
      navigate("/track");
    }
  };

  return (
    <div ref={pageRef}>
      {/* Hero Section */}
      <section style={{ padding: "48px 0 56px", borderBottom: "1px solid var(--border-hairline)" }}>
        <div
          className="container"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "40px",
            alignItems: "center",
          }}
        >
          <div>
            <span
              style={{
                display: "inline-block",
                padding: "6px 12px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: "var(--brand-primary-soft)",
                color: "var(--brand-primary)",
                fontWeight: 700,
                fontSize: "0.78rem",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: "16px",
              }}
            >
              {t.heroEyebrow}
            </span>
            <h1
              className="font-display"
              style={{
                fontSize: "clamp(2rem, 4vw, 3.1rem)",
                color: "var(--text-primary)",
                marginBottom: "16px",
              }}
            >
              {t.heroTitle}
            </h1>
            <p
              style={{
                fontSize: "1.08rem",
                color: "var(--text-secondary)",
                marginBottom: "24px",
                maxWidth: "560px",
              }}
            >
              {t.heroSubtitle}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
              <Link to={user ? "/submit" : "/register"} className="btn btn-accent">
                {t.ctaRegister}
                <ArrowRight size={18} />
              </Link>
              <Link to="/track" className="btn btn-outline">
                {t.ctaTrack}
              </Link>
            </div>

            <form
              onSubmit={handleQuickTrack}
              style={{
                display: "flex",
                gap: "8px",
                maxWidth: "460px",
                backgroundColor: "#FFFFFF",
                padding: "6px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <input
                type="text"
                className="input-field"
                style={{ border: "none", boxShadow: "none" }}
                placeholder={t.trackPlaceholder}
                value={quickRef}
                onChange={(e) => setQuickRef(e.target.value)}
                aria-label="Complaint Reference ID"
              />
              <button type="submit" className="btn btn-primary" style={{ whiteSpace: "nowrap" }}>
                <Search size={16} />
                {t.trackBtn}
              </button>
            </form>
          </div>

          <div>
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* How it works — clean editorial 4-column strip */}
      <section className="reveal-section" style={{ padding: "56px 0" }}>
        <div className="container">
          <h2 className="font-display" style={{ fontSize: "1.9rem", marginBottom: "8px" }}>
            {t.howItWorksTitle}
          </h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: "32px", maxWidth: "620px" }}>
            {t.howItWorksSubtitle}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "24px",
            }}
          >
            {[
              { title: t.step1Title, desc: t.step1Desc },
              { title: t.step2Title, desc: t.step2Desc },
              { title: t.step3Title, desc: t.step3Desc },
              { title: t.step4Title, desc: t.step4Desc },
            ].map((step, i) => (
              <div
                key={i}
                style={{
                  borderTop: "3px solid var(--brand-primary)",
                  paddingTop: "16px",
                }}
              >
                <h3 style={{ fontSize: "1.1rem", marginBottom: "8px", color: "var(--brand-primary)" }}>
                  {step.title}
                </h3>
                <p style={{ fontSize: "0.94rem", color: "var(--text-secondary)", margin: 0 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section
        className="reveal-section"
        style={{
          padding: "56px 0",
          backgroundColor: "var(--bg-card)",
          borderTop: "1px solid var(--border-hairline)",
          borderBottom: "1px solid var(--border-hairline)",
        }}
      >
        <div className="container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px", marginBottom: "32px" }}>
            <div>
              <h2 className="font-display" style={{ fontSize: "1.9rem", marginBottom: "8px" }}>
                {t.categoriesTitle}
              </h2>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>
                {t.categoriesSubtitle}
              </p>
            </div>
            <Link to={user ? "/submit" : "/login"} className="btn btn-primary">
              {t.ctaRegister}
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "16px",
            }}
          >
            {categories.map((cat) => (
              <div key={cat.id} className="card" style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {iconMap[cat.icon] || <Building2 size={22} />}
                </div>
                <div>
                  <h3 style={{ fontSize: "1.05rem", marginBottom: "4px" }}>
                    {language === "kn" ? cat.name_kn : cat.name_en}
                  </h3>
                  <p style={{ fontSize: "0.88rem", color: "var(--text-secondary)", margin: 0 }}>
                    {language === "kn" ? cat.description_kn : cat.description_en}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Citizens & Volunteers Split Band */}
      <section className="reveal-section" style={{ padding: "56px 0" }}>
        <div
          className="container"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "24px",
          }}
        >
          <div className="card" style={{ borderLeft: "4px solid var(--brand-primary)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px", color: "var(--brand-primary)" }}>
              <ShieldCheck size={22} />
              <h3 className="font-display" style={{ fontSize: "1.3rem" }}>For Rural Citizens</h3>
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>
              Submit complaints from your village in English or Kannada, attach photo evidence, receive a unique Reference ID, and track every status update without visiting the Panchayat office repeatedly.
            </p>
            <Link to="/register" className="btn btn-outline">Register as Citizen</Link>
          </div>

          <div className="card" style={{ borderLeft: "4px solid var(--brand-accent)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px", color: "var(--brand-accent)" }}>
              <Users size={22} />
              <h3 className="font-display" style={{ fontSize: "1.3rem" }}>For Gram Panchayat Volunteers</h3>
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>
              Review newly submitted ward complaints, verify field conditions, add internal field notes, prioritize urgent issues, and forward assignments directly to department officials.
            </p>
            <Link to="/register?role=VOLUNTEER" className="btn btn-accent">Apply as Volunteer</Link>
          </div>
        </div>
      </section>

      {/* Transparency & Accountability Band */}
      <section
        className="reveal-section"
        style={{
          padding: "48px 0",
          backgroundColor: "#1B4332",
          color: "#F7F6F2",
        }}
      >
        <div className="container" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "32px", alignItems: "center" }}>
          <div>
            <h2 className="font-display" style={{ fontSize: "1.85rem", color: "#FFFFFF", marginBottom: "12px" }}>
              {t.transparencyTitle}
            </h2>
            <p style={{ color: "#CFE0D7", margin: 0 }}>{t.transparencyDesc}</p>
          </div>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "12px" }}>
            {[
              "Immutable timestamped status history for every complaint",
              "Mandatory explanation if any complaint is rejected",
              "Citizens can reopen resolved tickets if the issue persists",
              "Role-based access control & audit logging on every action",
            ].map((item, idx) => (
              <li key={idx} style={{ display: "flex", alignItems: "center", gap: "10px", color: "#F7F6F2" }}>
                <CheckCircle2 size={18} color="#C85A17" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ & Contact */}
      <section className="reveal-section" style={{ padding: "56px 0 16px" }}>
        <div
          className="container"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "32px",
          }}
        >
          <div>
            <h2 className="font-display" style={{ fontSize: "1.7rem", marginBottom: "16px" }}>{t.faqTitle}</h2>
            <div style={{ display: "grid", gap: "12px" }}>
              {[
                {
                  q: "Can I track a complaint without logging in?",
                  a: "Yes. Use your Reference ID (e.g., GS-2026-DEMO01) on the Track Complaint page to view status and timeline updates.",
                },
                {
                  q: "Is GPS location mandatory?",
                  a: "No. You can enter your village and address manually. GPS coordinates are strictly optional and require your permission.",
                },
                {
                  q: "What if a resolved issue happens again?",
                  a: "Citizens can reopen any resolved complaint from their dashboard or tracking view by providing a short reason.",
                },
              ].map((faq, i) => (
                <div key={i} className="card" style={{ padding: "16px" }}>
                  <h4 style={{ margin: "0 0 6px", fontSize: "1rem" }}>{faq.q}</h4>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display" style={{ fontSize: "1.7rem", marginBottom: "16px" }}>{t.contactTitle}</h2>
            <div className="card">
              <p style={{ marginTop: 0, color: "var(--text-secondary)" }}>
                For assistance with complaint registration, volunteer onboarding, or data protection inquiries under the Digital Personal Data Protection (DPDP) framework:
              </p>
              <p style={{ marginBottom: "8px" }}>
                <strong>Project Team:</strong> Dept. of AI & ML, Karavali Institute of Technology, Neerumarga, Mangalore – 575029
              </p>
              <p style={{ marginBottom: "8px" }}>
                <strong>Grievance & Support Desk:</strong> support@gramseva.demo.local
              </p>
              <p style={{ marginBottom: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                Academic Project (2026–27) — Built for transparent Gram Panchayat governance.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
