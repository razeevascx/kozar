// Regenerate with bun scripts/social-image.tsx
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const lines = Array.from(
  { length: 44 },
  (_, i) =>
    `<path d="M ${540 + i * 12} 670 C ${1100 + i * 4} 420 ${660 + i * 12} ${310 - i * 7} 1280 ${24 + i * 11}"/>`,
).join("");
const backdrop = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="sky" cx="97%" cy="108%" r="105%">
<stop stop-color="#e3efff"/><stop offset=".23" stop-color="#6095ff"/>
<stop offset=".45" stop-color="#234ae6"/><stop offset=".76" stop-color="#102669"/>
<stop offset="1" stop-color="#050c22"/>
</radialGradient>
</defs>
<rect width="1200" height="630" fill="url(#sky)"/>
<g stroke="white" stroke-opacity=".24" fill="none">${lines}</g></svg>`;

async function renderPreview() {
  const logo = await readFile(join(process.cwd(), "public", "kozar.png"));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "72px 80px",
        color: "white",
        backgroundColor: "#081029",
        backgroundImage: `url(data:image/svg+xml;base64,${Buffer.from(backdrop).toString("base64")})`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          fontSize: 44,
          letterSpacing: -2,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse embeds the logo directly into the PNG. */}
        <img
          alt=""
          width={74}
          height={74}
          src={`data:image/png;base64,${logo.toString("base64")}`}
        />
        Kozar
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 86,
          fontSize: 83,
          lineHeight: 1.08,
          letterSpacing: -4,
        }}
      >
        <span>Connect your tools once.</span>
        <span style={{ color: "#c7daff" }}>Use them across AI.</span>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 42,
          fontSize: 32,
          letterSpacing: -0.8,
        }}
      >
        One MCP gateway for all your AI clients.
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}

const preview = await renderPreview();
await writeFile(
  "public/share.png",
  new Uint8Array(await preview.arrayBuffer()),
);
