/**
 * Term-lock staking desk (ArcenPay-style).
 * Reward for a term = principal × (apyPercent / 100) for that lock —
 * same as the reference desk (not day-prorated annualization).
 */

export type StakingTerm = {
  id: string;
  days: number;
  /** Yield paid at unlock for this lock, as a percent of principal. */
  apyPercent: number;
};

export const STAKING_TERMS: readonly StakingTerm[] = [
  { id: "7d", days: 7, apyPercent: 3.5 },
  { id: "30d", days: 30, apyPercent: 15 },
  { id: "90d", days: 90, apyPercent: 45 },
  { id: "180d", days: 180, apyPercent: 90 },
  { id: "360d", days: 360, apyPercent: 180 },
] as const;

export const DEFAULT_STAKING_TERM_ID = "30d";

/**
 * Solana wallet that receives lock deposits.
 * Empty until the staking treasury / program is published.
 */
export const STAKING_TREASURY =
  process.env.NEXT_PUBLIC_STAKING_TREASURY?.trim() || "";

export function getStakingTerm(id: string): StakingTerm {
  return (
    STAKING_TERMS.find((t) => t.id === id) ??
    STAKING_TERMS.find((t) => t.id === DEFAULT_STAKING_TERM_ID)!
  );
}

export function parseStakeAmount(raw: string): number {
  const n = Number(String(raw).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

/** Term reward paid at unlock (not annualized). */
export function termReward(principal: number, apyPercent: number): number {
  if (principal <= 0) return 0;
  return (principal * apyPercent) / 100;
}

export function termTicket(principal: number, apyPercent: number): number {
  return principal + termReward(principal, apyPercent);
}

export function formatTokenAmount(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatUsd(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "$0.00";
  if (n < 0.01) {
    return `$${n.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })}`;
  }
  return `$${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatApyLabel(apyPercent: number): string {
  const whole = Number.isInteger(apyPercent)
    ? String(apyPercent)
    : String(apyPercent);
  return `${whole}% APY`;
}
