import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Nav } from "@/components/landing/Nav";
import { Reveal } from "@/components/landing/Reveal";
import { TweetCard, TweetCardSkeleton } from "@/components/landing/TweetCard";
import { SiteFooter } from "@/components/site-footer";
import { FEATURED_DAPPS } from "@/lib/featured-dapps";
import { SITE_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Ecosystem",
  description:
    "Community games and tools built around Ghost Gas - featured posts from X.",
  alternates: { canonical: "/ecosystem" },
  openGraph: {
    title: "Ecosystem - Ghost Labs",
    description:
      "Community games and tools built around Ghost Gas - featured posts from X.",
    url: `${SITE_URL}/ecosystem`,
  },
};

export default function EcosystemPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <Nav />
      <main className="gutter pb-[120px] pt-[120px] md:pt-[140px]">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-8">
          <div>
            <span className="tag">Ecosystem</span>
            <h1 className="t-56 mt-6 max-w-[14ch]">Built on Ghost</h1>
            <p className="t-16 mt-4 max-w-[48ch] font-normal leading-[1.5] text-ink/65">
              Every community build we&apos;re featuring - games, tools, and
              experiments powered by Ghost Gas.
            </p>
          </div>
          <Link
            href="/#ecosystem"
            className="text-[15px] text-ink/55 underline underline-offset-4 hover:text-ink"
          >
            Back to home
          </Link>
        </div>

        {FEATURED_DAPPS.length === 0 ? (
          <p className="mt-16 text-[16px] text-ink/55">No featured posts yet.</p>
        ) : (
          <div className="mt-12 grid grid-cols-3 gap-2 sm:gap-4 md:gap-6">
            {FEATURED_DAPPS.map((dapp, i) => (
              <Reveal
                key={dapp.id}
                delay={Math.min(i, 6) * 60}
                className="min-w-0"
              >
                <Suspense fallback={<TweetCardSkeleton />}>
                  <TweetCard dapp={dapp} />
                </Suspense>
              </Reveal>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
