import { ImageResponse } from "next/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          background: "#060a12",
          color: "#f6f8fb",
        }}
      >
        <div style={{ fontSize: 28, color: "#63dcff", marginBottom: 24 }}>Aspect Marketing Solutions</div>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 980 }}>
          Find out why marketing is not bringing in customers.
        </div>
        <div style={{ fontSize: 28, color: "#b7c2d1", marginTop: 28 }}>
          Founder-led help from Edmonton, Kentucky. Start with a $49 audit.
        </div>
      </div>
    ),
    size,
  )
}
