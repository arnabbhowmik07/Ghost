import { BPS_DENOMINATOR, DEFAULT_FEE_BPS, DENOMINATION } from "./constants";

export function computePayout(
  denomination: bigint = DENOMINATION,
  feeBps: number = DEFAULT_FEE_BPS,
): { fee: bigint; payout: bigint } {
  const fee = (denomination * BigInt(feeBps)) / BPS_DENOMINATOR;
  return { fee, payout: denomination - fee };
}

export type PaygFeeInput = {
  /** Lamports the relayer expects to spend (sigs + priority + optional rent). */
  costLamports: bigint;
  /**
   * SOL/USDC price as USDC base units (6 dp) per 1 SOL.
   * Example: $150 → 150_000_000.
   */
  solUsdcPrice: bigint;
  /** Minimum gas fee in USDC base units (default 10_000 = 0.01 USDC). */
  minFeeRaw: bigint;
  /** Margin on top of converted cost, in bps (1000 = 10%). */
  marginBps: number;
  /** Protocol fee on transfer amount, in bps (0 recommended at launch). */
  protocolFeeBps: number;
  /** Transfer amount in USDC base units (for protocol fee). */
  amountRaw: bigint;
  /** Hard cap on total fee; quote must reject if this would go below cost. */
  maxFeeRaw: bigint;
};

export type PaygFeeResult = {
  costUsdc: bigint;
  gasRaw: bigint;
  protocolRaw: bigint;
  totalRaw: bigint;
};

/**
 * Integer fee math for pay-as-you-go Ghost Gas.
 * Shared by the relayer and UI so quoted totals match.
 */
export function computePaygFee(input: PaygFeeInput): PaygFeeResult {
  const {
    costLamports,
    solUsdcPrice,
    minFeeRaw,
    marginBps,
    protocolFeeBps,
    amountRaw,
    maxFeeRaw,
  } = input;

  if (costLamports < 0n || solUsdcPrice <= 0n || amountRaw < 0n) {
    throw new Error("invalid payg fee inputs");
  }
  const margin = Math.max(0, Math.min(10_000, Math.floor(marginBps)));
  const protocolBps = Math.max(0, Math.min(1_000, Math.floor(protocolFeeBps)));

  // costUsdc = ceil(costLamports * solUsdcPrice / 1e9)
  const numer = costLamports * solUsdcPrice;
  const costUsdc = (numer + 1_000_000_000n - 1n) / 1_000_000_000n;

  // gasFee = max(min, ceil(costUsdc * (10000 + margin) / 10000))
  const gasNumer = costUsdc * BigInt(10_000 + margin);
  const gasFromCost = (gasNumer + 9_999n) / 10_000n;
  const gasRaw = gasFromCost > minFeeRaw ? gasFromCost : minFeeRaw;

  const protocolRaw = (amountRaw * BigInt(protocolBps)) / 10_000n;
  let totalRaw = gasRaw + protocolRaw;
  if (totalRaw > maxFeeRaw) {
    totalRaw = maxFeeRaw;
  }

  if (totalRaw < costUsdc) {
    throw Object.assign(
      new Error("PAYG fee cap would under-recover network cost"),
      { code: "FEE_CAP_BELOW_COST" },
    );
  }

  return { costUsdc, gasRaw, protocolRaw, totalRaw };
}
