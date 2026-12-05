/**
 * Live USD pricing for gas credit deposits via Jupiter swap quotes (real liquidity).
 * Credits are always denominated in USDC micro-units (6 decimals).
 */

export const WSOL_MINT = "So11111111111111111111111111111111111111112";
/** Circle USDC on Solana mainnet - quote output mint when pricing other assets. */
export const MAINNET_USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const MAINNET_USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

/** Native SOL deposit only - not wrapped-SOL SPL (that uses the SPL path). */
export function isNativeMint(mint: string): boolean {
  const m = mint.trim().toLowerCase();
  return m === "native" || m === "sol";
}

export function quoteInputMint(mint: string): string {
  return isNativeMint(mint) ? WSOL_MINT : mint.trim();
}

type QuoteResult = {
  /** USDC base units (6 decimals) before haircut. */
  usdcOutRaw: string;
  routeLabel: string;
};

/**
 * Ask Jupiter what selling `amountRaw` of `inputMint` would yield in USDC
 * against live routes (liquidity-aware).
 */
export async function quoteDepositToUsdc(params: {
  inputMint: string;
  amountRaw: string;
  /** Mint used as quote currency (usually Circle USDC or the relayer USDC_MINT). */
  outputUsdcMint: string;
  slippageBps?: number;
}): Promise<QuoteResult> {
  const inputMint = quoteInputMint(params.inputMint);
  const outputMint = params.outputUsdcMint.trim();
  const amount = params.amountRaw.trim();
  if (!/^\d+$/.test(amount) || amount === "0") {
    throw Object.assign(new Error("amount must be a positive integer"), {
      statusCode: 400,
    });
  }

  if (inputMint === outputMint) {
    return { usdcOutRaw: amount, routeLabel: "1:1 USDC" };
  }

  const slippageBps = params.slippageBps ?? 100;
  const url = new URL("https://lite-api.jup.ag/swap/v1/quote");
  url.searchParams.set("inputMint", inputMint);
  url.searchParams.set("outputMint", outputMint);
  url.searchParams.set("amount", amount);
  url.searchParams.set("slippageBps", String(slippageBps));
  url.searchParams.set("restrictIntermediateTokens", "true");

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
  } catch (e: unknown) {
    throw Object.assign(
      new Error(
        `Price quote unavailable (${e instanceof Error ? e.message : String(e)})`,
      ),
      { statusCode: 502 },
    );
  }

  if (!res.ok) {
    throw Object.assign(
      new Error("No liquid route to USDC for this asset"),
      { statusCode: 400 },
    );
  }

  const json = (await res.json()) as {
    outAmount?: string;
    routePlan?: unknown[];
  };
  const outAmount = String(json.outAmount || "");
  if (!/^\d+$/.test(outAmount) || outAmount === "0") {
    throw Object.assign(
      new Error("Jupiter returned no USDC liquidity for this size"),
      { statusCode: 400 },
    );
  }

  return {
    usdcOutRaw: outAmount,
    routeLabel: `jupiter:${(json.routePlan || []).length || 1}-hop`,
  };
}

/** Apply haircut (bps) so credits are slightly under spot (price-move buffer). */
export function applyHaircut(usdcRaw: string, haircutBps: number): string {
  const rawBps = Number.isFinite(haircutBps) ? haircutBps : 200;
  const bps = Math.max(0, Math.min(5_000, Math.floor(rawBps)));
  const v = BigInt(usdcRaw);
  const kept = (v * BigInt(10_000 - bps)) / 10_000n;
  return kept.toString();
}

type SolUsdcPrice = {
  /** USDC base units (6 dp) per 1 SOL. */
  priceRaw: bigint;
  source: "jupiter";
  fetchedAt: number;
};

let solUsdcCache: SolUsdcPrice | null = null;

/** Test helper */
export function resetSolUsdcPriceCache() {
  solUsdcCache = null;
}

/** Divergence in bps between two positive prices (higher vs lower). */
export function priceDivergenceBps(a: bigint, b: bigint): number {
  if (a <= 0n || b <= 0n) return Number.POSITIVE_INFINITY;
  const hi = a > b ? a : b;
  const lo = a > b ? b : a;
  return Number(((hi - lo) * 10_000n) / lo);
}

async function jupiterPriceApiSolUsdc(): Promise<bigint | null> {
  try {
    const url = new URL("https://lite-api.jup.ag/price/v2");
    url.searchParams.set("ids", WSOL_MINT);
    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Record<string, { price?: string | number }>;
    };
    const raw = json.data?.[WSOL_MINT]?.price;
    if (raw == null) return null;
    const price = Number(raw);
    if (!Number.isFinite(price) || price <= 0) return null;
    // Convert dollars to USDC base units (6 dp), round up slightly.
    return BigInt(Math.ceil(price * 1_000_000));
  } catch {
    return null;
  }
}

/**
 * Live SOL→USDC price for PAYG fee quoting.
 * Primary: Jupiter 1-SOL swap quote. Secondary: Jupiter Price API.
 * Refuses (503) if stale (>60s) or sources diverge >2%.
 */
export async function getSolUsdcPrice(outputUsdcMint: string): Promise<{
  priceRaw: bigint;
  source: string;
}> {
  const now = Date.now();
  if (solUsdcCache && now - solUsdcCache.fetchedAt < 20_000) {
    return { priceRaw: solUsdcCache.priceRaw, source: solUsdcCache.source };
  }

  try {
    const primary = await quoteDepositToUsdc({
      inputMint: WSOL_MINT,
      amountRaw: "1000000000", // 1 SOL
      outputUsdcMint,
      slippageBps: 50,
    });
    // Round price UP so we never under-recover.
    let priceRaw = BigInt(primary.usdcOutRaw);

    const secondary = await jupiterPriceApiSolUsdc();
    if (secondary != null && secondary > 0n) {
      if (priceDivergenceBps(priceRaw, secondary) > 200) {
        throw Object.assign(
          new Error("SOL/USDC price sources diverge by more than 2%"),
          { statusCode: 503, reason: "PRICE_DIVERGENCE" },
        );
      }
      // Use the higher price (against the user by a tiny amount).
      if (secondary > priceRaw) priceRaw = secondary;
    }

    solUsdcCache = {
      priceRaw,
      source: "jupiter",
      fetchedAt: now,
    };
    return { priceRaw, source: "jupiter" };
  } catch (err: unknown) {
    const reason =
      err && typeof err === "object" && "reason" in err
        ? String((err as { reason?: string }).reason)
        : "";
    if (reason === "PRICE_DIVERGENCE") throw err;

    if (solUsdcCache && now - solUsdcCache.fetchedAt <= 60_000) {
      return { priceRaw: solUsdcCache.priceRaw, source: solUsdcCache.source };
    }
    if (solUsdcCache) {
      throw Object.assign(new Error("SOL/USDC price is stale"), {
        statusCode: 503,
      });
    }
    throw err;
  }
}
