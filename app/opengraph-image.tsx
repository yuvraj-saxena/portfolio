import { ImageResponse } from "next/og";
import { profile } from "@/content";

export const alt = `${profile.name} — A Mind Under Construction`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", background: "#0b0b0a", color: "#e8e2d4", padding: 64 }}>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: "#8a857b" }}>A MIND UNDER CONSTRUCTION</div>
        <div style={{ display: "flex", fontSize: 112, fontWeight: 900, lineHeight: 1, marginTop: 16 }}>YUVRAJ SAXENA</div>
        <div style={{ display: "flex", width: 240, height: 10, background: "#ff5a1f", marginTop: 28 }} />
        <div style={{ display: "flex", fontSize: 30, marginTop: 28 }}>{profile.tagline}</div>
      </div>
    ),
    { ...size },
  );
}