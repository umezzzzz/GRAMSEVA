import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, Menu, X, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandLogo } from "./BrandLogo";

export const Navbar: React.FC = () => {
  const { user, language, setLanguage, t, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
    setMenuOpen(false);
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        backgroundColor: "rgba(247, 246, 242, 0.94)",
        backdropFilter: "blur(8px)",
        borderBottom: "1px solid var(--border-hairline)",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "72px",
          gap: "16px",
        }}
      >
        <Link to="/" aria-label="GramSeva Home">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Main Navigation"
          style={{ display: "flex", alignItems: "center", gap: "8px" }}
          className="desktop-nav"
        >
          <Link to="/" className="btn btn-ghost">{t.navHome}</Link>
          <Link to="/track" className="btn btn-ghost">{t.navTrack}</Link>
          {user && <Link to="/submit" className="btn btn-ghost">{t.navSubmit}</Link>}
          {user && <Link to="/dashboard" className="btn btn-ghost">{t.navDashboard}</Link>}
          {user && (user.role === "VOLUNTEER" || user.role === "PANCHAYAT_ADMIN" || user.role === "SUPER_ADMIN") && (
            <Link to="/volunteer" className="btn btn-ghost">{t.navVolunteer}</Link>
          )}
          {user && (user.role === "DEPARTMENT_OFFICIAL" || user.role === "PANCHAYAT_ADMIN" || user.role === "SUPER_ADMIN") && (
            <Link to="/admin" className="btn btn-ghost">{t.navAdmin}</Link>
          )}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
            onClick={() => setLanguage(language === "en" ? "kn" : "en")}
            aria-label="Switch Language"
          >
            <Globe size={16} />
            {language === "en" ? "ಕನ್ನಡ" : "English"}
          </button>

          {user ? (
            <>
              <Link
                to="/profile"
                className="btn btn-ghost desktop-only"
                style={{ padding: "8px 12px", fontSize: "0.85rem" }}
              >
                <UserIcon size={16} />
                {user.full_name.split(" ")[0]}
              </Link>
              <button
                type="button"
                className="btn btn-ghost desktop-only"
                onClick={handleLogout}
                style={{ padding: "8px 12px", fontSize: "0.85rem", color: "var(--status-err-fg)" }}
                aria-label={t.navLogout}
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <div className="desktop-only" style={{ display: "flex", gap: "8px" }}>
              <Link to="/login" className="btn btn-ghost">{t.navLogin}</Link>
              <Link to="/register" className="btn btn-primary">{t.navRegister}</Link>
            </div>
          )}

          <button
            type="button"
            className="btn btn-ghost mobile-only"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          style={{
            borderTop: "1px solid var(--border-hairline)",
            backgroundColor: "var(--bg-card)",
            padding: "16px 24px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <Link to="/" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navHome}</Link>
          <Link to="/track" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navTrack}</Link>
          {user ? (
            <>
              <Link to="/submit" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navSubmit}</Link>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navDashboard}</Link>
              {(user.role === "VOLUNTEER" || user.role === "PANCHAYAT_ADMIN" || user.role === "SUPER_ADMIN") && (
                <Link to="/volunteer" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navVolunteer}</Link>
              )}
              {(user.role === "DEPARTMENT_OFFICIAL" || user.role === "PANCHAYAT_ADMIN" || user.role === "SUPER_ADMIN") && (
                <Link to="/admin" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>{t.navAdmin}</Link>
              )}
              <Link to="/profile" onClick={() => setMenuOpen(false)} className="btn btn-ghost" style={{ justifyContent: "flex-start" }}>Profile & Privacy</Link>
              <button type="button" onClick={handleLogout} className="btn btn-outline" style={{ justifyContent: "flex-start" }}>{t.navLogout}</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn btn-outline">{t.navLogin}</Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="btn btn-primary">{t.navRegister}</Link>
            </>
          )}
        </div>
      )}

      <style>{`
        .desktop-nav .btn {
          white-space: nowrap;
          padding: 8px 12px;
          font-size: 0.88rem;
        }
        @media (max-width: 960px) {
          .desktop-nav, .desktop-only { display: none !important; }
        }
        @media (min-width: 961px) {
          .mobile-only { display: none !important; }
        }
      `}</style>
    </header>
  );
};
