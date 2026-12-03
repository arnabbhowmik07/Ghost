/**
 * Token display metadata (symbol + icon) keyed by mint.
 * Known majors are local; everything else comes from Jupiter Tokens API.
 */

import { MAINNET_USDC_MINT } from "./config";

export const WSOL_MINT = "So11111111111111111111111111111111111111112";
export const MAINNET_USDT_MINT =
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

export type TokenMeta = {
  symbol: string;
  icon?: string;
};

const SOL_ICON =
  "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png";
const USDC_ICON =
  "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png";
const USDT_ICON =
  "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.png";

const KNOWN: Record<string, TokenMeta> = {
  native: { symbol: "SOL", icon: SOL_ICON },
  [WSOL_MINT]: { symbol: "SOL", icon: SOL_ICON },
  [MAINNET_USDC_MINT]: { symbol: "USDC", icon: USDC_ICON },
  [MAINNET_USDT_MINT]: { symbol: "USDT", icon: USDT_ICON },
};

const cache = new Map<string, TokenMeta>();

function lookupKey(mint: string): string {
  const m = mint.trim();
  if (m.toLowerCase() === "native" || m.toLowerCase() === "sol") return "native";
  return m;
}

/** Mint used for Jupiter search (native SOL → WSOL). */
export function metaQueryMint(mint: string): string {
  const key = lookupKey(mint);
  return key === "native" ? WSOL_MINT : key;
}

export function knownTokenMeta(mint: string): TokenMeta | undefined {
  return KNOWN[lookupKey(mint)];
}

/**
 * Resolve symbol + icon for many mints. Uses local knowns first, then one
 * Jupiter batch search for the rest. Safe to call from the browser.
 */
export async function fetchTokenMetaMap(
  mints: string[],
): Promise<Map<string, TokenMeta>> {
  const out = new Map<string, TokenMeta>();
  const needFetch: string[] = [];

  for (const raw of mints) {
    const key = lookupKey(raw);
    if (!key) continue;
    if (out.has(key)) continue;

    const known = KNOWN[key];
    if (known) {
      out.set(key, known);
      cache.set(key, known);
      continue;
    }
    const hit = cache.get(key);
    if (hit) {
      out.set(key, hit);
      continue;
    }
    needFetch.push(key);
  }

  if (needFetch.length === 0) return out;

  const queryMints = [
    ...new Set(needFetch.map((m) => metaQueryMint(m))),
  ];

  try {
    // Chunk to stay under Jupiter's 100-mint query limit.
    for (let i = 0; i < queryMints.length; i += 80) {
      const chunk = queryMints.slice(i, i + 80);
      const url = `https://lite-api.jup.ag/tokens/v2/search?query=${encodeURIComponent(chunk.join(","))}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) continue;
      const rows = (await res.json()) as Array<{
        id?: string;
        symbol?: string;
        icon?: string | null;
      }>;
      for (const row of rows) {
        if (!row?.id) continue;
        const meta: TokenMeta = {
          symbol: (row.symbol || "").trim() || row.id.slice(0, 4),
          icon: row.icon || undefined,
        };
        cache.set(row.id, meta);
        out.set(row.id, meta);
      }
    }
  } catch {
    /* offline / rate-limit — callers keep shortAddr labels */
  }

  for (const key of needFetch) {
    if (out.has(key)) continue;
    const q = metaQueryMint(key);
    const fromQ = out.get(q);
    if (fromQ) {
      out.set(key, fromQ);
      cache.set(key, fromQ);
    }
  }

  return out;
}
