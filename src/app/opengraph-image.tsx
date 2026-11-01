import { ImageResponse } from "next/og";
import { siteDescription, siteName } from "@/lib/site";

export const alt = `${siteName} — Analisador de Metadados e SEO`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRAND = "#4f46e5";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          gap: 28,
          padding: "80px 96px",
          background: "#0a0a0a",
          backgroundImage: `radial-gradient(circle at 85% 20%, ${BRAND}55, transparent 60%)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 88,
            height: 88,
            borderRadius: 22,
            background: BRAND,
          }}
        >
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="white" strokeWidth="2.3" />
            <line
              x1="21"
              y1="21"
              x2="16.65"
              y2="16.65"
              stroke="white"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div
          style={{ display: "flex", fontSize: 72, fontWeight: 700, color: "white" }}
        >
          {siteName}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 32,
            color: "#a1a1aa",
            maxWidth: 820,
            lineHeight: 1.4,
          }}
        >
          {siteDescription}
        </div>
      </div>
    ),
    { ...size },
  );
}
