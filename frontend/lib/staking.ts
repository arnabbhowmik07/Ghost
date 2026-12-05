import { Transaction } from "@solana/web3.js";
import { RELAYER_URL } from "./config";
import { explorerTx } from "./addresses";

export const STAKE_SEND_WINDOW_MS = 5 * 60 * 1000;

export type StakingConfig = {
  enabled: boolean;
  treasury: string | null;
  mint: string;
  terms: { id: string; days: number; apyPercent: number }[];
  depositCount: number;
  gasless: boolean;
};

export type StakeDeposit = {
  signature: string;
  wallet: string;
  amountRaw: string;
  amountUi: string;
  decimals: number;
  termId: string;
  termDays: number;
  apyPercent: number;
  depositedAt: string;
  unlockAt: string;
  mint: string;
  treasury: string;
};

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
}

function isBlockhashError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("blockhash not found") ||
    m.includes("blockhash expired") ||
    m.includes("block height exceeded") ||
    m.includes("transaction has expired")
  );
}

export async function fetchStakingConfig(): Promise<StakingConfig> {
  const res = await fetch(`${RELAYER_URL}/v1/staking/config`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not load staking config");
  return res.json();
}

export async function fetchStakePositions(
  wallet: string,
): Promise<{ positions: StakeDeposit[]; depositCount: number }> {
  const q = new URLSearchParams({ wallet });
  const res = await fetch(`${RELAYER_URL}/v1/staking/positions?${q}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not load stake positions");
  const json = await res.json();
  return {
    positions: (json.positions ?? []) as StakeDeposit[],
    depositCount: Number(json.depositCount ?? 0),
  };
}

async function prepareStakeTx(params: {
  from: string;
  amountRaw: string;
  termId: string;
}): Promise<string> {
  const res = await fetch(`${RELAYER_URL}/v1/staking/prepare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      from: params.from,
      amount: params.amountRaw,
      termId: params.termId,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Staking prepare failed");
  return String(json.transaction);
}

async function submitStakeTx(transactionB64: string): Promise<{
  signature: string;
  explorer: string;
  deposit: StakeDeposit;
}> {
  const res = await fetch(`${RELAYER_URL}/v1/staking/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transaction: transactionB64 }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Staking submit failed");
  const signature = String(json.signature);
  return {
    signature,
    explorer: json.explorer || explorerTx(signature),
    deposit: json.deposit as StakeDeposit,
  };
}

/**
 * Gasless stake deposit: Ghost is feePayer (no gas note).
 * Retries prepare+sign on blockhash expiry within STAKE_SEND_WINDOW_MS.
 */
export async function stakeDeposit(params: {
  from: string;
  amountRaw: string;
  termId: string;
  signTransaction: <T extends Transaction>(tx: T) => Promise<T>;
}): Promise<{ signature: string; explorer: string; deposit: StakeDeposit }> {
  const deadline = Date.now() + STAKE_SEND_WINDOW_MS;
  let lastError: Error | null = null;
  let attempt = 0;

  while (Date.now() < deadline) {
    attempt += 1;
    try {
      const transactionB64 = await prepareStakeTx({
        from: params.from,
        amountRaw: params.amountRaw,
        termId: params.termId,
      });
      const tx = Transaction.from(b64ToBytes(transactionB64));
      const signed = await params.signTransaction(tx);
      const serialized = signed.serialize({
        requireAllSignatures: false,
        verifySignatures: false,
      });
      return await submitStakeTx(bytesToB64(serialized));
    } catch (e: unknown) {
      const err = e instanceof Error ? e : new Error(String(e));
      lastError = err;
      const remaining = deadline - Date.now();
      if (!isBlockhashError(err.message) || remaining <= 0) {
        throw err;
      }
      if (attempt >= 8) {
        throw new Error(
          `${err.message} (retried ${attempt} times - try Lock again)`,
        );
      }
    }
  }

  throw lastError ?? new Error("Stake window expired - try Lock again");
}
