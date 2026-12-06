/**
 * Token + staking flags for the marketing site.
 * Stake desk is term-lock (see `@/src/config/staking`) with fixed unlock yields.
 * Flip STAKING_ENABLED to open the desk UI.
 *
 * Social and footer URLs live in `@/lib/links` so they never drift.
 */

export {
  FOOTER_COLUMNS,
  LINKS,
  SITE_URL,
  SOCIAL_LINKS,
  isExternalHref,
} from "@/lib/links";

export const TOKEN_SYMBOL = "GHOSTLHQ";

/** Pump.fun / Solana mint (CA). */
export const TOKEN_MINT = "iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump";

/** Solana pair address for the DexScreener embed. */
export const DEXSCREENER_PAIR = "EtfHb9q4gnnj2ue9RKaGBUmeQEnxSeeEZL2tRX4SZmHD";

export const PUMPFUN_URL = `https://pump.fun/coin/${TOKEN_MINT}`;
export const DEXSCREENER_URL = `https://dexscreener.com/solana/${DEXSCREENER_PAIR}`;
export const SOLSCAN_TOKEN_URL = `https://solscan.io/token/${TOKEN_MINT}`;

/** When false, stake UI stays in placeholder mode (token can still be live). */
export const STAKING_ENABLED = true;

export function dexscreenerEmbedUrl(pair = DEXSCREENER_PAIR): string | null {
  const trimmed = pair.trim();
  if (!trimmed) return null;
  const q = new URLSearchParams({
    embed: "1",
    loadChartSettings: "0",
    chartLeftToolbar: "0",
    chartDefaultOnMobile: "1",
    chartTheme: "dark",
    theme: "dark",
    chartStyle: "0",
    chartType: "usd",
    interval: "15",
  });
  return `https://dexscreener.com/solana/${trimmed}?${q.toString()}`;
}

export const SITE = {
  name: "Ghost",
  brand: "Ghost Labs",
  tagline: "Prepaid gas and private rails for Solana.",
  url: "https://ghostlabshq.xyz",
  copyrightYear: 2026,
} as const;
