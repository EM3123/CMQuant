import type { Metadata } from "next";
import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { challengeHref, gamePath, gameName, parseShare, shareText } from "@/lib/board";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(v: string | string[] | undefined): string | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

// The image URL carries the same query as this page, so the preview a chat app
// shows is always for exactly the score in the link.
function queryString(sp: { [key: string]: string | string[] | undefined }): string {
  const q = new URLSearchParams();
  for (const key of ["g", "seed", "s", "n", "b"]) {
    const v = first(sp[key]);
    if (v !== null) q.set(key, v);
  }
  return q.toString();
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const share = parseShare((k) => first(sp[k]));
  const image = `/api/og?${queryString(sp)}`;

  const title = share
    ? `${share.name ? `${share.name} scored ` : ""}${share.score.toLocaleString("en-US")} on ${gameName(
        share.game,
      )} — CMQuant`
    : "CMQuant";
  const description = share
    ? shareText(share)
    : "Sixty-second games for mental arithmetic, estimation and probability.";

  return {
    title,
    description,
    // A score link is for one conversation, not for a search result.
    robots: { index: false },
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const share = parseShare((k) => first(sp[k]));

  return (
    <Wing wing="comp" scroll sky="live">
      <nav className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-4 py-2">
        <Wordmark />
      </nav>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-7 px-5 py-10">
        {share ? (
          <>
            <div className="flex w-full max-w-[360px] flex-col rounded-panel border border-hairline-strong bg-surface-sunken px-7 py-8 shadow-panel">
              <div className="flex items-baseline justify-between">
                <Wordmark href={null} />
                <span className="text-[10px] uppercase tracking-[0.18em] text-secondary">
                  {gameName(share.game)}
                </span>
              </div>

              <div className="flex flex-col items-center py-12">
                {share.name && (
                  <span className="mb-2 text-[11px] text-muted">{share.name} scored</span>
                )}
                <span className="text-[10px] uppercase tracking-[0.18em] text-secondary">
                  Score
                </span>
                <span className="tabular mt-1 text-[4.5rem] leading-none text-primary">
                  {share.score.toLocaleString("en-US")}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-hairline pt-4">
                <span className="tabular text-[10px] text-muted">{share.seed}</span>
                <span className="text-[10px] text-muted">cmquant</span>
              </div>
            </div>

            {share.board.length > 1 && (
              <div className="w-full max-w-[360px] rounded-panel border border-hairline px-6 py-5">
                <span className="text-[10px] uppercase tracking-[0.18em] text-secondary">
                  Friends board
                </span>
                <table className="mt-3 w-full text-sm">
                  <tbody>
                    {share.board.map((row, i) => {
                      const mine =
                        share.name !== null && row.name.toLowerCase() === share.name.toLowerCase();
                      return (
                        <tr
                          key={row.name}
                          className={`border-t border-hairline first:border-t-0 ${
                            mine ? "text-rare" : "text-primary"
                          }`}
                        >
                          <td className="tabular w-8 py-1.5 text-muted">{i + 1}</td>
                          <td className="py-1.5">{row.name}</td>
                          <td className="tabular py-1.5 text-right">
                            {row.score.toLocaleString("en-US")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              <Link
                href={challengeHref(gamePath(share.game), share.seed, {
                  score: share.score,
                  board: share.board,
                })}
                className="inline-flex min-h-11 items-center rounded-control border border-hairline-strong px-7 py-3 text-xs uppercase tracking-[0.18em] text-primary transition-colors hover:border-accent-ink hover:text-accent-ink"
              >
                Play these questions
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:text-accent-ink"
              >
                What is CMQuant?
              </Link>
            </div>

            <p className="max-w-xs text-center text-[11px] text-muted">
              Scores here were reported by each player&apos;s own browser and are not verified.
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-5 py-16 text-center">
            <p className="text-sm text-primary">This score link is broken or incomplete.</p>
            <p className="max-w-xs text-[12px] text-secondary">
              Ask whoever sent it for a fresh one, or start a round of your own.
            </p>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-control border border-hairline-strong px-7 py-3 text-xs uppercase tracking-[0.18em] text-primary transition-colors hover:border-accent-ink hover:text-accent-ink"
            >
              Go to CMQuant
            </Link>
          </div>
        )}
      </div>

      <SiteFooter />
    </Wing>
  );
}
