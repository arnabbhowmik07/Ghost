import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/landing/Nav";
import { TurnArrow } from "@/components/landing/marks";
import { SiteFooter } from "@/components/site-footer";
import { StakeFaq } from "@/components/stake/stake-faq";
import { StakePanel } from "@/components/stake/stake-panel";
import { LINKS } from "@/lib/links";
import {
  STAKING_TERMS,
  STAKING_TREASURY,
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
    body: "Choose a term and send tokens to the staking treasury. Your deposit becomes an active position.",
  },
  {
    title: "Earn the term yield",
    body: "Each lock pays a fixed yield at unlock — longer terms earn a higher rate.",
  },
  {
    title: "Watch the market",
    body: "Keep an eye on the chart while your position is locked. Unlock returns principal plus reward.",
  },
  {
    title: "Unlock on schedule",
    body: "When the term ends, claim your ticket. Early exits follow the rules published with the staking program.",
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
        <header className="gutter border-b border-ink/10 bg-paper pb-16 pt-28 md:pb-20 md:pt-36">
          <div className="flex flex-wrap items-center gap-3">
            <p className="tag">Token</p>
            <span className="border border-ink/15 bg-sun px-3 py-1 text-[12px] tracking-[-0.01em] text-ink">
              {STAKING_ENABLED ? "Lock desk open" : "Token live · staking soon"}
            </span>
          </div>
          <h1 className="t-56 mt-6 max-w-[16ch]">
            Lock ${TOKEN_SYMBOL}. Pick a term.
          </h1>
          <p className="t-20 mt-5 max-w-[44ch] font-normal leading-[1.45] text-ink/65">
            Send ${TOKEN_SYMBOL} to the staking treasury and track the market.
            Lock terms run from {STAKING_TERMS[0].days} to{" "}
            {STAKING_TERMS[STAKING_TERMS.length - 1].days} days — up to{" "}
            {formatApyLabel(maxApy)}.
          </p>
          <p className="mt-4 break-all font-mono text-[12px] leading-relaxed text-ink/45 md:text-[13px]">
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
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={PUMPFUN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-[10px] bg-ink px-[18px] py-[13px] text-[17px] leading-none tracking-[-0.01em] text-cream"
            >
              Buy on Pump.fun
              <TurnArrow className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[3px]" />
            </a>
            <a
              href={DEXSCREENER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center border border-ink/20 bg-transparent px-[18px] py-[13px] text-[17px] leading-none tracking-[-0.01em] text-ink"
            >
              DexScreener
            </a>
            <Link
              href={LINKS.login}
              className="inline-flex items-center border border-ink/20 bg-transparent px-[18px] py-[13px] text-[17px] leading-none tracking-[-0.01em] text-ink"
            >
              Connect wallet
            </Link>
          </div>
        </header>

        <section className="gutter border-b border-ink/10 py-10 md:py-12">
          <div className="grid gap-px bg-ink/10 sm:grid-cols-3">
            <div className="bg-cream px-5 py-6 md:px-6">
              <p className="t-14 text-ink/50">Treasury deposits</p>
              <p className="t-28 mt-3 tabular-nums">0</p>
            </div>
            <div className="bg-cream px-5 py-6 md:px-6">
              <p className="t-14 text-ink/50">Terms</p>
              <p className="t-28 mt-3 tabular-nums">{STAKING_TERMS.length}</p>
            </div>
            <div className="bg-cream px-5 py-6 md:px-6">
              <p className="t-14 text-ink/50">Top lock yield</p>
              <p className="t-28 mt-3 tabular-nums">{formatApyLabel(maxApy)}</p>
            </div>
          </div>
          <p className="mt-5 max-w-[52ch] t-14 font-normal leading-[1.5] text-ink/55">
            Connect your wallet and deposit ${TOKEN_SYMBOL} to start earning
            staking rewards. Lock terms and payouts settle when the staking
            program is wired to this desk.
          </p>
        </section>

        <section className="gutter grid gap-8 py-14 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:py-20">
          <div>
            <p className="tag">Position</p>
            <h2 className="t-48 mt-5 max-w-[14ch]">Lock desk</h2>
            <p className="t-16 mt-5 max-w-[42ch] font-normal leading-[1.5] text-ink/65">
              Pick a term, enter an amount, and preview the ticket you receive
              at unlock. Longer locks pay a higher yield.
            </p>

            <div className="mt-10 border border-ink/15 bg-paper p-5 md:p-6">
              <p className="tag">Locked ${TOKEN_SYMBOL}</p>
              <h3 className="t-28 mt-3">Active positions</h3>
              <p className="mt-4 t-14 font-normal leading-[1.5] text-ink/55">
                Connect a wallet to see your balance and open locks. Transfers
                to the treasury are recorded here once settlement is live.
              </p>
              {STAKING_TREASURY ? (
                <p className="mt-5 break-all font-mono text-[12px] text-ink/45">
                  Treasury {STAKING_TREASURY}
                </p>
              ) : (
                <p className="mt-5 t-14 font-normal text-ink/45">
                  Treasury address publishes with the staking program.
                </p>
              )}
            </div>
          </div>
          <StakePanel />
        </section>

        <section className="border-y border-ink/10 bg-paper">
          <div className="gutter py-16 md:py-20">
            <p className="tag">Flow</p>
            <h2 className="t-48 mt-5">How locking works</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {steps.map((step, i) => (
                <article
                  key={step.title}
                  className="border border-ink/15 bg-cream p-5 md:p-6"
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
          <section className="gutter py-16 md:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="tag">Market</p>
                <h2 className="t-48 mt-5">Chart</h2>
                <p className="mt-3 t-14 font-normal text-ink/55">
                  Pump.fun ${TOKEN_SYMBOL}/SOL on DexScreener.
                </p>
              </div>
              <a
                href={DEXSCREENER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="t-14 text-ink/55 underline-offset-2 hover:text-ink hover:underline"
              >
                Open on DexScreener
              </a>
            </div>
            <div className="mt-8 overflow-hidden border border-ink/15 bg-coal">
              <iframe
                title={`${TOKEN_SYMBOL} DexScreener chart`}
                src={chartUrl}
                className="h-[420px] w-full md:h-[520px]"
                allow="clipboard-write"
                loading="lazy"
              />
            </div>
          </section>
        ) : null}

        <section className="gutter border-t border-ink/10 py-16 md:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div>
              <p className="tag">FAQ</p>
              <h2 className="t-48 mt-5">Questions</h2>
              <p className="t-16 mt-5 max-w-[36ch] font-normal leading-[1.5] text-ink/65">
                Terms, yields, unlocks, and how this relates to Ghost Gas.
              </p>
            </div>
            <StakeFaq />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
