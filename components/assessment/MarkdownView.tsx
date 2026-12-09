import type { ReactNode } from "react";
import Link from "next/link";
import { parseMarkdown, parseInline, type Block, type Inline } from "@/lib/markdown";

/**
 * Renders a study module from its parsed blocks. The output is React elements
 * throughout, so the document text is escaped by React and never injected as
 * HTML. Tables scroll sideways rather than widening the page.
 */

function Spans({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((s: Inline, i: number) => {
        if (s.t === "strong") return <strong key={i} className="text-primary">{s.text}</strong>;
        if (s.t === "em") return <em key={i}>{s.text}</em>;
        if (s.t === "code")
          return (
            <code key={i} className="tabular border border-hairline px-1 py-0.5 text-[0.9em] text-primary">
              {s.text}
            </code>
          );
        if (s.t === "link") {
          const external = /^https?:/.test(s.href);
          return external ? (
            <a
              key={i}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-ink underline underline-offset-4 hover:text-primary"
            >
              {s.text}
            </a>
          ) : (
            <Link key={i} href={s.href} className="text-accent-ink underline underline-offset-4 hover:text-primary">
              {s.text}
            </Link>
          );
        }
        return <span key={i}>{s.text}</span>;
      })}
    </>
  );
}

function Block({ b }: { b: Block }): ReactNode {
  if (b.t === "h") {
    const cls =
      b.level === 1
        ? "font-display text-2xl font-medium uppercase tracking-wing text-primary"
        : b.level === 2
          ? "mt-12 border-t border-hairline pt-8 font-display text-xl font-medium uppercase tracking-wing text-primary"
          : "mt-8 text-[12px] uppercase tracking-[0.18em] text-primary";
    const Tag = b.level === 1 ? "h1" : b.level === 2 ? "h2" : "h3";
    return (
      <Tag className={cls}>
        <Spans text={b.text} />
      </Tag>
    );
  }
  if (b.t === "p") return <p className="leading-relaxed"><Spans text={b.text} /></p>;
  if (b.t === "ul")
    return (
      <ul className="list-disc space-y-2 pl-5 leading-relaxed">
        {b.items.map((it, i) => (
          <li key={i}><Spans text={it} /></li>
        ))}
      </ul>
    );
  if (b.t === "ol")
    return (
      <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
        {b.items.map((it, i) => (
          <li key={i}><Spans text={it} /></li>
        ))}
      </ol>
    );
  if (b.t === "quote")
    return (
      <blockquote className="border-l border-hairline-strong pl-4 text-secondary">
        <Spans text={b.text} />
      </blockquote>
    );
  if (b.t === "hr") return <hr className="border-hairline" />;
  if (b.t === "answer")
    return (
      <details className="group border border-hairline">
        <summary className="cursor-pointer select-none px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-secondary transition-colors hover:text-primary">
          <span className="group-open:hidden">Show answer</span>
          <span className="hidden group-open:inline">Hide answer</span>
        </summary>
        <div className="space-y-4 border-t border-hairline px-3 py-3">
          {b.blocks.map((inner, i) => (
            <Block key={i} b={inner} />
          ))}
        </div>
      </details>
    );
  if (b.t === "code")
    return (
      <pre className="overflow-x-auto border border-hairline bg-surface-sunken p-4 text-[12px] leading-relaxed text-primary">
        {b.text}
      </pre>
    );
  return (
    <div className="overflow-x-auto border border-hairline">
      <table className="w-full text-left text-[12px]">
        <thead className="border-b border-hairline text-[10px] uppercase tracking-[0.12em] text-secondary">
          <tr>
            {b.head.map((h, i) => (
              <th key={i} className="px-3 py-2 font-normal">
                <Spans text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {b.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className="px-3 py-2 align-top leading-relaxed">
                  <Spans text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MarkdownView({ src }: { src: string }) {
  return (
    <div className="space-y-5 text-sm text-secondary">
      {parseMarkdown(src).map((b, i) => (
        <Block key={i} b={b} />
      ))}
    </div>
  );
}
