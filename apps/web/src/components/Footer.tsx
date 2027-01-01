import React from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";

export const Footer: React.FC = () => {
  return (
    <footer
      style={{
        backgroundColor: "#143326",
        color: "#F7F6F2",
        padding: "48px 0 32px",
        marginTop: "64px",
      }}
    >
      <div className="container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "32px",
            marginBottom: "32px",
          }}
        >
          <div>
            <div style={{ filter: "brightness(1.15)", marginBottom: "12px" }}>
              <BrandLogo showText={false} size={40} />
            </div>
            <h3 className="font-display" style={{ fontSize: "1.25rem", marginBottom: "8px", color: "#FFFFFF" }}>
              GRAMSEVA
            </h3>
            <p style={{ fontSize: "0.9rem", color: "#CFE0D7", margin: 0 }}>
              Digital Complaint Portal for Gram Panchayat Volunteers. Connecting rural citizens, volunteers, and Panchayat departments with transparent tracking.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: "0.95rem", marginBottom: "12px", color: "#FFFFFF" }}>Portal Links</h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "8px", fontSize: "0.9rem", color: "#CFE0D7" }}>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/track">Track Complaint</Link></li>
              <li><Link to="/submit">Register Complaint</Link></li>
              <li><Link to="/login">Volunteer & Admin Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: "0.95rem", marginBottom: "12px", color: "#FFFFFF" }}>Data Protection & Governance</h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "8px", fontSize: "0.9rem", color: "#CFE0D7" }}>
              <li><Link to="/privacy">Privacy Policy (DPDP Act)</Link></li>
              <li><Link to="/terms">Terms of Use</Link></li>
              <li><Link to="/profile">Data Deletion Request</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: "0.95rem", marginBottom: "12px", color: "#FFFFFF" }}>Academic Project Identity</h4>
            <p style={{ fontSize: "0.85rem", color: "#CFE0D7", margin: 0, lineHeight: 1.7 }}>
              Department of Artificial Intelligence & Machine Learning<br />
              Karavali Institute of Technology, Neerumarga, Mangalore – 575029<br />
              Academic Year: 2026–27
            </p>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "20px",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "12px",
            fontSize: "0.82rem",
            color: "#A9C4B7",
          }}
        >
          <span>© 2026–27 GRAMSEVA Civic Tech Project — Karavali Institute of Technology, Mangalore.</span>
          <span>Demo records are clearly labeled as DEMO DATA. Not an official government portal.</span>
        </div>
      </div>
    </footer>
  );
};
