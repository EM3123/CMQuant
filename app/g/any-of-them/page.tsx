import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { AnyOfThemGame } from "@/components/anyofthem/AnyOfThemGame";
import { Wordmark } from "@/components/site/Wordmark";

export default function AnyOfThemPage() {
  return (
    <Wing wing="consult">
      <nav className="flex shrink-0 items-center justify-between border-b border-hairline px-4 py-2">
        <Wordmark />
        <Link
          href="/market-making"
          className="text-[10px] uppercase tracking-[0.3em] text-secondary transition-colors hover:text-rare"
        >
          Practice
        </Link>
      </nav>

      <AnyOfThemGame />

      <SiteFooter />
    </Wing>
  );
}
