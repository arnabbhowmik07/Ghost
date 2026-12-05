import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Nav } from "@/components/landing/Nav";
import { Reveal } from "@/components/landing/Reveal";
import { TurnArrow } from "@/components/landing/marks";
import { SiteFooter } from "@/components/site-footer";
import { LINKS, SITE_URL } from "@/lib/links";

export const metadata: Metadata = {
  title: "Ambassador Program",
  description:
    "Become a Ghost Labs ambassador. Represent the community, create content, host events, and grow with a $10,000 prize pool.",
  alternates: { canonical: "/ambassador" },
  openGraph: {
    title: "Ambassador Program - Ghost Labs",
    description:
      "Become a voice behind the future of Ghost Labs. Apply to the Ambassador Program.",
    url: `${SITE_URL}/ambassador`,
    images: [{ url: "/ambassador-hero.jpg" }],
  },
};

const benefits = [
  "Represent Ghost Labs in your local and online communities",
  "Create content that teaches prepaid gas and private rails on Solana",
  "Network with builders, creators, and early Ghost users",
  "Shape community ideas, research, and go-to-market experiments",
  "Compete for rewards from a $10,000 ambassador prize pool",
] as const;

const tracks = [
  {
    title: "Content Creator",
    body: "Write, design, record, or meme. Explain Ghost Gas, Shield, and the zero-SOL send story in your voice.",
    items: [
      "Threads, blogs, and video walkthroughs",
      "Memes and visual explainers",
      "Tutorials that help people top up and send",
    ],
  },
  {
    title: "Community Builder",
    body: "Host spaces, meetups, and workshops. Bring people into Telegram, Discord, and real rooms.",
    items: [
      "Online AMAs and Twitter/X Spaces",
      "Local meetups and campus sessions",
      "Technical workshops on Ghost Gas flows",
    ],
  },
] as const;

const faqs = [
  {
    q: "Who is this program for?",
    a: "Creators, community leads, students, and anyone who wants to explain Ghost Labs clearly and grow the ecosystem - online or IRL.",
  },
  {
    q: "Where do I apply?",
    a: "Use the Apply button on this page. It opens our Google Form. We’ll review submissions on a rolling basis.",
  },
  {
    q: "Is there a prize pool?",
    a: "Yes. The Ambassador Program includes a $10,000 prize pool for active ambassadors and standout contributions.",
  },
  {
    q: "Do I need to be technical?",
    a: "No. Technical depth helps for workshops, but strong storytelling and community skills matter just as much.",
  },
  {
    q: "Who can I talk to for more info?",
    a: "Reach us on Telegram or Discord linked in the footer, or mention @ghostlabshq on X.",
  },
] as const;

function ApplyButton({ className = "" }: { className?: string }) {
  return (
    <a
      href={LINKS.ambassadorApply}
      target="_blank"
      rel="noopener noreferrer"
      className={`group inline-flex items-center gap-[10px] bg-sun px-[20px] py-[14px] text-[17px] leading-none tracking-[-0.01em] text-ink ${className}`}
    >
      Apply
      <TurnArrow className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[3px]" />
    </a>
  );
}

export default function AmbassadorPage() {
  return (
    <div className="landing-root min-h-screen bg-cream text-ink">
      <a id="top" />
      <Nav />

      <main>
        {/* Hero - full-bleed program art */}
        <header className="relative isolate min-h-[78vh] overflow-hidden bg-night text-cream" data-nav-on-dark>
          <Image
            src="/ambassador-hero.jpg"
            alt="Ghost Labs Ambassador Program - prize pool $10,000"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/55 to-night/25" />

          <div className="relative gutter flex min-h-[78vh] flex-col justify-end pb-14 pt-32 md:pb-20 md:pt-40">
            <Reveal>
              <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-sun">
                Community
              </p>
              <h1 className="t-56 mt-4 max-w-[14ch] text-cream">
                Ambassador Program
              </h1>
              <p className="t-20 mt-5 max-w-[42ch] font-normal leading-[1.45] text-cream/75">
                Become a voice behind the future of Ghost Labs. Represent the
                community, spread the vision, and grow alongside people shaping
                what&apos;s next.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <ApplyButton />
                <span className="border border-sun/60 bg-sun/15 px-3 py-2 text-[13px] tracking-[-0.01em] text-sun">
                  Prize pool · $10,000
                </span>
              </div>
            </Reveal>
          </div>
        </header>

        {/* What */}
        <section className="gutter border-b border-ink/10 bg-cream py-[80px] md:py-[110px]">
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16">
            <Reveal>
              <h2 className="t-48 max-w-[16ch]">What is the program?</h2>
            </Reveal>
            <Reveal delay={80}>
              <p className="t-20 max-w-[52ch] font-normal leading-[1.5] text-ink/70">
                A community initiative for people who want to advocate for Ghost
                Gas - prepaid Solana fees so wallets with zero SOL can still
                send - and help others understand private rails without the
                usual funding leak.
              </p>
              <p className="t-16 mt-6 max-w-[52ch] font-normal leading-[1.5] text-ink/60">
                Ambassadors create content, host events, and onboard users.
                Strong contributions are eligible for the $10,000 prize pool.
              </p>
            </Reveal>
          </div>
        </section>

        {/* Benefits */}
        <section className="gutter border-b border-ink/10 bg-sand py-[80px] md:py-[110px]">
          <Reveal>
            <h2 className="t-48 max-w-[18ch]">Benefits of becoming an ambassador</h2>
          </Reveal>
          <ul className="mt-12 border-t border-ink/15">
            {benefits.map((b, i) => (
              <li
                key={b}
                className="grid grid-cols-[48px_1fr] gap-4 border-b border-ink/15 py-5 md:gap-6"
              >
                <span className="font-mono text-[12px] tracking-[0.06em] text-ink/40">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="t-20 max-w-[48ch] font-normal text-ink/80">{b}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Tracks */}
        <section className="gutter border-b border-ink/10 bg-cream py-[80px] md:py-[110px]">
          <Reveal>
            <h2 className="t-48 max-w-[18ch]">Explore paths as an ambassador</h2>
            <p className="t-16 mt-5 max-w-[40ch] font-normal text-ink/60">
              Pick the lane that fits - or do both.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {tracks.map((t, i) => (
              <Reveal key={t.title} delay={i * 80}>
                <article className="flex h-full flex-col border border-ink/15 bg-paper p-6 md:p-8">
                  <h3 className="t-28">{t.title}</h3>
                  <p className="t-16 mt-4 font-normal leading-[1.5] text-ink/65">
                    {t.body}
                  </p>
                  <ul className="mt-8 space-y-3 border-t border-ink/10 pt-6">
                    {t.items.map((item) => (
                      <li
                        key={item}
                        className="t-14 flex gap-3 font-normal text-ink/70"
                      >
                        <span className="mt-[7px] size-1.5 shrink-0 bg-ink" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="gutter border-b border-ink/10 bg-cream py-[80px] md:py-[110px]">
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-16">
            <div>
              <h2 className="t-48 sticky top-[120px]">Questions</h2>
            </div>
            <dl className="border-t border-ink/15">
              {faqs.map((f) => (
                <div key={f.q} className="border-b border-ink/15 py-6">
                  <dt className="t-20">{f.q}</dt>
                  <dd className="t-16 mt-3 max-w-[52ch] font-normal leading-[1.5] text-ink/60">
                    {f.a}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="gutter bg-night py-[96px] text-cream md:py-[120px]">
          <Reveal>
            <h2 className="t-48 max-w-[14ch] text-cream">Ready to apply?</h2>
            <p className="t-16 mt-5 max-w-[40ch] font-normal leading-[1.5] text-cream/65">
              Tell us who you are and how you want to help. Applications open in
              the Google Form.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ApplyButton />
              <Link
                href={LINKS.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center border border-cream/25 px-[18px] py-[13px] text-[16px] text-cream/80 hover:border-cream/50 hover:text-cream"
              >
                Join Telegram
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
