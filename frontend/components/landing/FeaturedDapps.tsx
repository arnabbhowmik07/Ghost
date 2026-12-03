import Link from "next/link";
import { Reveal } from "@/components/landing/Reveal";
import { TweetCard } from "@/components/landing/TweetCard";
import { TurnArrow } from "@/components/landing/marks";
import { FEATURED_DAPPS, featuredHomeDapps } from "@/lib/featured-dapps";

export function FeaturedDapps() {
  const items = featuredHomeDapps();
  if (items.length === 0) return null;

  const hasMore = FEATURED_DAPPS.length > items.length;

  return (
    <section
      id="ecosystem"
      className="gutter scroll-mt-24 border-t border-ink/10 bg-cream py-[96px] md:py-[110px]"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-8">
        <Reveal>
          <span className="tag">Ecosystem</span>
          <h2 className="t-48 mt-6 max-w-[16ch]">Built on Ghost</h2>
          <p className="t-16 mt-4 max-w-[42ch] font-normal leading-[1.5] text-ink/65">
            Games and tools the community shipped — straight from X.
          </p>
        </Reveal>
        <Link
          href="/ecosystem"
          className="group inline-flex items-center gap-2 text-[16px] tracking-[-0.01em] text-ink underline-offset-4 hover:underline"
        >
          Show all
          <TurnArrow className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[3px]" />
          {hasMore ? (
            <span className="font-mono text-[11px] text-ink/40">
              {FEATURED_DAPPS.length}
            </span>
          ) : null}
        </Link>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
        {items.map((dapp, i) => (
          <Reveal key={dapp.id} delay={i * 80} className="min-w-0">
            <TweetCard dapp={dapp} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
