import { ImageResponse } from "next/og"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #c9ff3d, #95e8ff)",
          color: "#061018",
          fontSize: 20,
          fontWeight: 800,
        }}
      >
        A
      </div>
    ),
    size,
  )
}
