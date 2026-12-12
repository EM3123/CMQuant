import type { Metadata } from "next";
import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { FriendsBoards } from "@/components/site/FriendsBoards";

export const metadata: Metadata = {
  title: "Friends — CMQuant",
  description: "Every challenge board you have been sent or started.",
};

// Static: the boards live in this browser's storage, so the client component
// reads them after load and the server has nothing to render for them.
export default function FriendsPage() {
  return (
    <Wing wing="comp" scroll sky="live">
      <nav className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-4 py-2">
        <Wordmark />
        <div className="flex items-center gap-3 whitespace-nowrap text-[10px] uppercase tracking-[0.12em] text-secondary sm:gap-5 sm:tracking-[0.18em]">
          <Link href="/firm" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Firm</span>
            <span className="max-sm:hidden">My Firm</span>
          </Link>
          <Link href="/daily" className="text-rare transition-colors hover:text-primary">
            Daily
          </Link>
          <Link href="/comp" className="transition-colors hover:text-primary">
            Comp
          </Link>
          <Link href="/poker" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Poker</span>
            <span className="max-sm:hidden">Poker Lab</span>
          </Link>
          <Link href="/consulting" className="transition-colors hover:text-primary">
            <span className="sm:hidden">Case</span>
            <span className="max-sm:hidden">Consulting</span>
          </Link>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
        <h1 className="mb-2 font-display text-2xl font-medium uppercase tracking-wing text-primary">
          Friends
        </h1>
        <p className="mb-6 text-sm text-secondary">
          Every challenge board you have been sent or started.
        </p>
        <FriendsBoards />
      </div>

      <SiteFooter />
    </Wing>
  );
}
