import React from "react";

export const BrandLogo: React.FC<{ size?: number; showText?: boolean }> = ({
  size = 36,
  showText = true,
}) => {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#1B4332" />
        <path
          d="M16 44C16 32 23 20 32 16C41 20 48 32 48 44"
          stroke="#F7F6F2"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M32 16V48"
          stroke="#F7F6F2"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M23 36L29.5 42L42 28"
          stroke="#C85A17"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}>
          <span
            className="font-display"
            style={{ fontSize: "1.25rem", fontWeight: 700, color: "#1B4332", letterSpacing: "0.02em" }}
          >
            GRAMSEVA
          </span>
          <span style={{ fontSize: "0.68rem", color: "#4A5953", fontWeight: 600, letterSpacing: "0.06em" }}>
            PANCHAYAT PORTAL
          </span>
        </span>
      )}
    </span>
  );
};
