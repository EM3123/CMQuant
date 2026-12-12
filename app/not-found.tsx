import Link from "next/link";
import { Wing } from "@/components/Wing";
import { SiteFooter } from "@/components/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/comp", label: "Comp" },
  { href: "/poker", label: "Poker Lab" },
  { href: "/assessment", label: "Quant" },
  { href: "/consulting", label: "Consulting" },
  { href: "/daily", label: "Daily" },
  { href: "/search", label: "Search" },
];

export default function NotFound() {
  return (
    <Wing wing="comp" scroll sky="live">
      <nav className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-4 py-2">
        <Wordmark />
      </nav>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-16">
        <span className="text-[10px] uppercase tracking-[0.18em] text-secondary">404</span>
        <h1 className="mt-2 font-display text-3xl font-medium uppercase tracking-wing text-primary">
          Page not found
        </h1>
        <p className="mt-4 text-[12px] leading-relaxed text-secondary">
          There is nothing at this address. It may have moved, or the link may
          have a typo in it.
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-3">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="flex min-h-11 items-center justify-center rounded-control border border-hairline px-4 text-xs uppercase tracking-[0.18em] text-secondary transition-colors hover:border-accent-ink hover:text-accent-ink"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <SiteFooter />
    </Wing>
  );
}
