import { ImageResponse } from "next/og";
import { gameName, parseShare } from "@/lib/board";
import { SITE_TAGLINE } from "@/lib/site";

// Satori cannot read CSS variables, so the card's colours are written out here.
// They match the site tokens: background, text and accent.
const BG = "#0b0c10";
const TEXT = "#e5e9f0";
const ACCENT = "#ef3a47";
const MUTED = "#8a93a3";

// A link is its own cache key and never changes meaning, so the image can be
// kept for a long time by chat apps and the CDN.
const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", fontSize: size, letterSpacing: size * 0.2, color: TEXT }}>
      <span style={{ color: ACCENT }}>CM</span>
      <span>QUANT</span>
    </div>
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const share = parseShare((k) => searchParams.get(k));
  const options = { width: 1200, height: 630, headers: { "Cache-Control": CACHE } };

  // A broken link still gets a card: a chat app that hit an error would show
  // nothing at all, which looks worse than the generic one.
  if (!share) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: BG,
            color: TEXT,
            padding: 80,
          }}
        >
          <Wordmark size={96} />
          <div
            style={{
              display: "flex",
              marginTop: 40,
              fontSize: 34,
              color: MUTED,
              textAlign: "center",
              maxWidth: 900,
            }}
          >
            {SITE_TAGLINE}
          </div>
        </div>
      ),
      options,
    );
  }

  const rows = share.board.length > 1 ? share.board.slice(0, 3) : [];
  // The score is as large as the room allows and no larger: ten million with
  // a board beside it does not fit at the size a four-digit score can use.
  const scoreText = share.score.toLocaleString("en-US");
  const room = rows.length > 0 ? 620 : 1040;
  const scoreSize = Math.min(200, Math.floor(room / (scoreText.length * 0.6)));
  // Same idea for the board: the longest row sets the size for all of them.
  const longest = rows.reduce(
    (n, r) => Math.max(n, r.name.length + r.score.toLocaleString("en-US").length + 5),
    0,
  );
  const rowSize = Math.min(32, Math.floor(380 / (Math.max(longest, 1) * 0.56)));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BG,
          color: TEXT,
          padding: "56px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Wordmark size={34} />
          <div style={{ display: "flex", fontSize: 34, color: MUTED }}>{gameName(share.game)}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {share.name ? (
              <div style={{ display: "flex", fontSize: 36, color: MUTED }}>{`${share.name} scored`}</div>
            ) : null}
            <div style={{ display: "flex", fontSize: scoreSize, lineHeight: 1.05, color: TEXT }}>
              {share.score.toLocaleString("en-US")}
            </div>
          </div>

          {rows.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", width: 380 }}>
              {rows.map((row, i) => {
                const mine = share.name !== null && row.name.toLowerCase() === share.name.toLowerCase();
                return (
                  <div
                    key={row.name}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: rowSize,
                      padding: "10px 0",
                      borderBottom: `1px solid ${MUTED}`,
                      color: mine ? ACCENT : TEXT,
                    }}
                  >
                    <span style={{ display: "flex", marginRight: 24 }}>{`${i + 1}  ${row.name}`}</span>
                    <span style={{ display: "flex" }}>{row.score.toLocaleString("en-US")}</span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", fontSize: 32, color: MUTED }}>
          Same questions, same order. Beat it.
        </div>
      </div>
    ),
    options,
  );
}
