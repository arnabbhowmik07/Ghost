import type { Metadata } from "next";
import { Nav } from "@/components/landing/Nav";
import { TurnArrow } from "@/components/landing/marks";
import { SiteFooter } from "@/components/site-footer";
import { StakeChartEmbed } from "@/components/stake/stake-chart-embed";
import { StakeDesk } from "@/components/stake/stake-desk";
import { StakeFaq } from "@/components/stake/stake-faq";
import { StakeStats } from "@/components/stake/stake-stats";
import { StakeWalletControl } from "@/components/stake/stake-wallet-control";
import {
  STAKING_TERMS,
  formatApyLabel,
} from "@/src/config/staking";
import {
  DEXSCREENER_PAIR,
  DEXSCREENER_URL,
  PUMPFUN_URL,
  SOLSCAN_TOKEN_URL,
  STAKING_ENABLED,
  TOKEN_MINT,
  TOKEN_SYMBOL,
  dexscreenerEmbedUrl,
} from "@/src/config/site";

export const metadata: Metadata = {
  title: `Stake $${TOKEN_SYMBOL}`,
  description: `Lock $${TOKEN_SYMBOL}, pick a term, and preview your reward. Track the market while the staking desk records treasury deposits.`,
};

const steps = [
  {
    title: `Lock $${TOKEN_SYMBOL}`,
    body: "Choose a term and send tokens to the staking treasury. Ghost pays the SOL fee. Your deposit is logged as a lock.",
  },
  {
    title: "Earn the term yield",
    body: "Each lock pays a fixed yield at unlock - longer terms earn a higher rate.",
  },
  {
    title: "Watch the market",
    body: "Keep an eye on the chart while your position is locked.",
  },
  {
    title: "Rewards paid manually",
    body: "After unlock, Ghost distributes principal + yield from the deposit log. No auto-claim in this release.",
  },
] as const;

export default function StakePage() {
  const chartUrl = dexscreenerEmbedUrl(DEXSCREENER_PAIR);
  const maxApy = Math.max(...STAKING_TERMS.map((t) => t.apyPercent));

  return (
    <div className="landing-root min-h-screen bg-cream text-ink">
      <a id="top" />
      <Nav />

      <main>
        <header className="gutter border-b border-ink/10 bg-paper pb-12 pt-24 md:pb-20 md:pt-36">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <p className="tag">Token</p>
            <span className="border border-ink/15 bg-sun px-2.5 py-1 text-[11px] tracking-[-0.01em] text-ink sm:px-3 sm:text-[12px]">
              {STAKING_ENABLED ? "Lock desk open" : "Token live · staking soon"}
            </span>
          </div>
          <h1 className="t-56 mt-5 max-w-[16ch] md:mt-6">
            Lock ${TOKEN_SYMBOL}. Pick a term.
          </h1>
          <p className="t-20 mt-4 max-w-[44ch] font-normal leading-[1.45] text-ink/65 md:mt-5">
            Send ${TOKEN_SYMBOL} to the staking treasury and track the market.
            Lock terms run from {STAKING_TERMS[0].days} to{" "}
            {STAKING_TERMS[STAKING_TERMS.length - 1].days} days - up to{" "}
            {formatApyLabel(maxApy)}. Gasless submit is sponsored by Ghost.
          </p>
          <p className="mt-4 break-all font-mono text-[11px] leading-relaxed text-ink/45 sm:text-[12px] md:text-[13px]">
            CA{" "}
            <a
              href={SOLSCAN_TOKEN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-ink/20 underline-offset-2 hover:text-ink"
            >
              {TOKEN_MINT}
            </a>
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap">
            <a
              href={PUMPFUN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-full items-center justify-center gap-[10px] bg-ink px-[18px] py-[13px] text-[16px] leading-none tracking-[-0.01em] text-cream sm:w-auto sm:text-[17px]"
            >
              Buy on Pump.fun
              <TurnArrow className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[3px]" />
            </a>
            <a
              href={DEXSCREENER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center border border-ink/20 bg-transparent px-[18px] py-[13px] text-[16px] leading-none tracking-[-0.01em] text-ink sm:w-auto sm:text-[17px]"
            >
              DexScreener
            </a>
          </div>
        </header>

        <StakeStats />

        <div className="gutter pt-10 md:pt-12">
          <StakeWalletControl />
        </div>

        <StakeDesk />

        <section className="border-y border-ink/10 bg-paper">
          <div className="gutter py-12 md:py-20">
            <p className="tag">Flow</p>
            <h2 className="t-48 mt-5">How locking works</h2>
            <div className="mt-8 grid gap-3 sm:gap-4 md:mt-10 md:grid-cols-2 xl:grid-cols-4">
              {steps.map((step, i) => (
                <article
                  key={step.title}
                  className="min-w-0 border border-ink/15 bg-cream p-4 sm:p-5 md:p-6"
                >
                  <p className="font-mono text-[12px] tracking-[0.08em] text-ink/40">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="t-20 mt-4">{step.title}</h3>
                  <p className="t-14 mt-3 font-normal leading-[1.5] text-ink/60">
                    {step.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {chartUrl ? (
          <section className="gutter py-12 md:py-20">
            <StakeChartEmbed src={chartUrl} openUrl={DEXSCREENER_URL} />
          </section>
        ) : null}

        <section className="gutter border-t border-ink/10 py-12 md:py-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
            <div className="min-w-0">
              <p className="tag">FAQ</p>
              <h2 className="t-48 mt-5">Questions</h2>
              <p className="t-16 mt-5 max-w-[36ch] font-normal leading-[1.5] text-ink/65">
                Terms, yields, unlocks, and how this relates to Ghost Gas.
              </p>
            </div>
            <div className="min-w-0">
              <StakeFaq />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
