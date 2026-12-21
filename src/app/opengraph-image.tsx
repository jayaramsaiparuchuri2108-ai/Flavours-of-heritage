import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Flavours of Heritage — homemade Andhra pickles, podis and sweets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default share card (WhatsApp, Instagram, Google, X). Pages with their own photo override it. */
export default async function OpengraphImage() {
  // A flat brand card (no photo) keeps the PNG small enough for WhatsApp link previews.
  const logo = await readFile(path.join(process.cwd(), "public/images/brand/logo.png"));
  const src = (b: Buffer, type: string) => `data:${type};base64,${b.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#7A1C24" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "radial-gradient(circle at 85% 20%, #9E2E38 0%, #7A1C24 45%, #4A0E14 100%)" }} />
        <div style={{ position: "absolute", right: -120, bottom: -120, width: 520, height: 520, borderRadius: 999, border: "2px solid rgba(227,182,90,0.35)", display: "flex" }} />
        <div style={{ position: "absolute", right: -40, bottom: -40, width: 360, height: 360, borderRadius: 999, border: "2px solid rgba(227,182,90,0.25)", display: "flex" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px", width: 1040, color: "#FAF6F2" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src(logo, "image/png")} alt="" width={120} height={120} style={{ borderRadius: 999, background: "#FAF6F2" }} />
          <div style={{ marginTop: 36, fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -1 }}>Flavours of Heritage</div>
          <div style={{ marginTop: 22, fontSize: 36, lineHeight: 1.3, color: "#F3E3C3" }}>Homemade Andhra pickles, karam podis, masalas &amp; sweets</div>
          <div style={{ marginTop: 34, display: "flex", fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: "#E3B65A" }}>Small batch · No preservatives · Pan-India delivery</div>
        </div>
      </div>
    ),
    size,
  );
}
