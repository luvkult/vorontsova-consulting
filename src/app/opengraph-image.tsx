import { ImageResponse } from "next/og";

// Default site-wide OG card. Per-route overrides (course detail, club, etc.)
// can place their own opengraph-image.tsx in their segment folder.
export const runtime = "nodejs";
export const contentType = "image/png";
export const size = { width: 1200, height: 630 };

export default async function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px 96px",
          background: "linear-gradient(138deg, #F62A89 0%, #CF205D 98.51%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            letterSpacing: 8,
            textTransform: "uppercase",
            opacity: 0.85,
            marginBottom: 24,
          }}
        >
          Воронцова Консалтинг
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 92,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          Школа бизнес-наставничества
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 40,
            fontSize: 32,
            opacity: 0.95,
            maxWidth: 920,
            lineHeight: 1.35,
          }}
        >
          Курсы, менторинг и закрытый клуб для женщин в бизнесе
        </div>
      </div>
    ),
    { ...size },
  );
}
