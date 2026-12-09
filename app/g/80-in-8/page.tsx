import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { EightyInEightGame } from "@/components/eightyineight/EightyInEightGame";
import { Wordmark } from "@/components/site/Wordmark";

export default function EightyInEightPage() {
  return (
    <Wing wing="consult">
      <nav className="flex shrink-0 items-center justify-between border-b border-hairline px-4 py-2">
        <Wordmark />
        <Link
          href="/assessment/games"
          className="text-[10px] uppercase tracking-[0.3em] text-secondary transition-colors hover:text-rare"
        >
          Assessment
        </Link>
      </nav>

      <EightyInEightGame />

      <SiteFooter />
    </Wing>
  );
}
