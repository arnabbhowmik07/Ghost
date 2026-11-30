import Link from "next/link";

const CORE = [
  { href: "/", label: "Homepage", blurb: "Ghost Gas product overview" },
  { href: "/docs", label: "Docs", blurb: "How it works, notes, API" },
  { href: "/docs/fees", label: "Fees", blurb: "Network cost + 1–2% platform fee" },
  { href: "/blog", label: "All guides", blurb: "Every Ghost Labs post" },
] as const;

type Related = { href: string; label: string };

export function BlogRelated({ related = [] }: { related?: Related[] }) {
  return (
    <aside className="mt-16 border-t border-ink/15 pt-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/45">
        Keep reading
      </p>
      <ul className="mt-5 space-y-3">
        {related.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="t-16 font-medium text-ink underline decoration-ink/20 underline-offset-4 transition-colors hover:decoration-ink/60"
            >
              {item.label}
            </Link>
          </li>
        ))}
        {CORE.map((item) => (
          <li key={item.href} className="t-14 text-ink/65">
            <Link
              href={item.href}
              className="font-medium text-ink underline decoration-ink/20 underline-offset-4 transition-colors hover:decoration-ink/60"
            >
              {item.label}
            </Link>
            {" — "}
            {item.blurb}
          </li>
        ))}
      </ul>
    </aside>
  );
}
