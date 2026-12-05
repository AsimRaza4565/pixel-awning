import { ImageResponse } from "next/og";
import { getSite, siteParams } from "@/lib/sites";

export const alt = "Website concept preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export function generateStaticParams() {
  return siteParams();
}

/** The link preview shown when the demo URL is pasted into email or chat. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const site = getSite((await params).slug);
  const name = site?.businessName ?? "Website concept";
  const p = site?.palette;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: p?.bg ?? "#ffffff",
          color: p?.text ?? "#111111",
        }}
      >
        <div style={{ display: "flex", width: 120, height: 12, background: p?.primary ?? "#111111" }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: p?.muted ?? "#555555", letterSpacing: 2 }}>{site?.tagline ?? ""}</div>
          <div style={{ fontSize: name.length > 22 ? 84 : 108, fontWeight: 700, lineHeight: 1.02, marginTop: 18 }}>
            {name}
          </div>
          <div style={{ fontSize: 36, marginTop: 24, color: p?.muted ?? "#555555" }}>{site?.heroHeadline ?? ""}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: p?.muted ?? "#555555" }}>
          Redesign concept{site ? ` by ${site.concept.studioName}` : ""}
        </div>
      </div>
    ),
    size,
  );
}
