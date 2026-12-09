
import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "OnionFrys - Discover Something Different";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "90px",
          background: "#111111",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            fontSize: 30,
            color: "#d6a34a",
            marginBottom: 30,
          }}
        >
          ONIONFRYS
        </div>

        <div
          style={{
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.1,
          }}
        >
          Discover Something Different.
        </div>

        <div
          style={{
            fontSize: 27,
            color: "#cccccc",
            marginTop: 35,
          }}
        >
          Unique Products. Digital Finds.
        </div>

        <div
          style={{
            fontSize: 22,
            color: "#999999",
            marginTop: 45,
          }}
        >
          onionfrys.store
        </div>
      </div>
    ),
    size
  );
}
