import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
} from "@solana/spl-token";
import {
  ComputeBudgetProgram,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { writeFileAtomic } from "./atomic-write.js";
import { explorerTx, loadConfig } from "./config.js";
import {
  GAS_CU_LIMIT,
  GAS_CU_LIMIT_MAX,
  GAS_CU_PRICE,
  GAS_CU_PRICE_MAX,
  assertSponsoredTransferTx,
  readU64LE,
} from "./gas.js";
import { getConnection, loadRelayerKeypair } from "./solana.js";

/** Pump.fun $GHOSTLHQ mint - stake deposits only accept this token. */
export const STAKING_MINT =
  process.env.STAKING_MINT?.trim() ||
  "iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump";

const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
);

const MEMO_PREFIX = "ghost-stake:v1:";

/** Lock terms - keep in sync with frontend/src/config/staking.ts */
export const STAKING_TERMS = [
  { id: "7d", days: 7, apyPercent: 3.5 },
  { id: "30d", days: 30, apyPercent: 15 },
  { id: "90d", days: 90, apyPercent: 45 },
  { id: "180d", days: 180, apyPercent: 90 },
  { id: "360d", days: 360, apyPercent: 180 },
] as const;

export type StakeTermId = (typeof STAKING_TERMS)[number]["id"];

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

const __dirname = dirname(fileURLToPath(import.meta.url));
let persistDir: string | null = null;
let deposits: StakeDeposit[] = [];

export function configureStaking(dataDir?: string) {
  persistDir =
    dataDir && dataDir.length > 0 ? dataDir : join(__dirname, "..", "data");
  loadDeposits();
}

function depositsFile(): string {
  return join(
    persistDir || join(__dirname, "..", "data"),
    "stake-deposits.json",
  );
}

function loadDeposits() {
  const file = depositsFile();
  if (!existsSync(file)) {
    deposits = [];
    return;
  }
  try {
    deposits = JSON.parse(readFileSync(file, "utf8")) as StakeDeposit[];
  } catch {
    deposits = [];
  }
}

function saveDeposits() {
  writeFileAtomic(depositsFile(), JSON.stringify(deposits, null, 2));
}

function stakingEnabled(): boolean {
  const cfg = loadConfig();
  if (process.env.STAKING_ENABLED === "0") return false;
  if (process.env.STAKING_ENABLED === "1") return true;
  // Default on when treasury is set.
  return Boolean(cfg.stakingTreasury);
}

function requireTreasury(): PublicKey {
  const cfg = loadConfig();
  if (!cfg.stakingTreasury) {
    throw Object.assign(
      new Error("STAKING_TREASURY is not configured"),
      { statusCode: 503 },
    );
  }
  return cfg.stakingTreasury;
}

function getTerm(termId: string) {
  const term = STAKING_TERMS.find((t) => t.id === termId);
  if (!term) {
    throw Object.assign(
      new Error(`Unknown stake term: ${termId}`),
      { statusCode: 400 },
    );
  }
  return term;
}

export function encodeStakeMemo(termId: string, days: number): string {
  return `${MEMO_PREFIX}${termId}:${days}`;
}

export function parseStakeMemo(
  raw: string,
): { termId: string; days: number } | null {
  const text = raw.trim();
  if (!text.startsWith(MEMO_PREFIX)) return null;
  const rest = text.slice(MEMO_PREFIX.length);
  const [termId, daysStr] = rest.split(":");
  const days = Number(daysStr);
  if (!termId || !Number.isFinite(days)) return null;
  const term = STAKING_TERMS.find((t) => t.id === termId && t.days === days);
  if (!term) return null;
  return { termId: term.id, days: term.days };
}

function memoIx(message: string): TransactionInstruction {
  return new TransactionInstruction({
    keys: [],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(message, "utf8"),
  });
}

function parseAmountRaw(raw: string): bigint {
  if (!/^\d+$/.test(raw)) {
    throw Object.assign(new Error("amount must be an integer string"), {
      statusCode: 400,
    });
  }
  const n = BigInt(raw);
  if (n <= 0n) {
    throw Object.assign(new Error("amount must be positive"), {
      statusCode: 400,
    });
  }
  const min = BigInt(process.env.STAKING_MIN_AMOUNT_RAW || "1");
  if (n < min) {
    throw Object.assign(
      new Error(`amount below minimum (${min.toString()})`),
      { statusCode: 400 },
    );
  }
  return n;
}

function assertPubkey(label: string, value: string): PublicKey {
  try {
    return new PublicKey(value);
  } catch {
    throw Object.assign(new Error(`Invalid ${label}`), { statusCode: 400 });
  }
}

function formatUiAmount(raw: bigint, decimals: number): string {
  const neg = raw < 0n;
  const v = neg ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = v % base;
  const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  const body = fracStr.length ? `${whole}.${fracStr}` : whole.toString();
  return neg ? `-${body}` : body;
}

export function getStakingPublicConfig() {
  const cfg = loadConfig();
  const treasury = cfg.stakingTreasury?.toBase58() ?? null;
  const enabled = stakingEnabled() && Boolean(treasury);
  return {
    enabled,
    treasury,
    mint: STAKING_MINT,
    terms: STAKING_TERMS.map((t) => ({ ...t })),
    depositCount: deposits.length,
    gasless: true,
  };
}

export function listStakeDeposits(): StakeDeposit[] {
  return deposits.slice();
}

export function positionsForWallet(wallet: string): StakeDeposit[] {
  const w = wallet.trim();
  if (!w) return [];
  return deposits.filter((d) => d.wallet === w);
}

export type StakePrepareInput = {
  from: string;
  amount: string;
  termId: string;
};

export async function prepareStakeDeposit(
  input: StakePrepareInput,
): Promise<{ transaction: string; feePayer: string; memo: string }> {
  if (!stakingEnabled()) {
    throw Object.assign(new Error("Staking is disabled"), { statusCode: 503 });
  }
  const treasury = requireTreasury();
  const from = assertPubkey("from", input.from);
  const term = getTerm(String(input.termId || ""));
  const amount = parseAmountRaw(String(input.amount || ""));
  const mint = new PublicKey(STAKING_MINT);

  if (from.equals(treasury)) {
    throw Object.assign(
      new Error("from must not be the staking treasury"),
      { statusCode: 400 },
    );
  }

  const relayer = loadRelayerKeypair();
  const connection = getConnection();
  const tokenProgram = await resolveTokenProgram(connection, mint);
  const mintAccount = await getMint(connection, mint, "confirmed", tokenProgram);

  const fromAta = getAssociatedTokenAddressSync(
    mint,
    from,
    false,
    tokenProgram,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const toAta = getAssociatedTokenAddressSync(
    mint,
    treasury,
    false,
    tokenProgram,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  try {
    const source = await getAccount(connection, fromAta, "confirmed", tokenProgram);
    if (source.amount < amount) {
      throw Object.assign(new Error("Insufficient token balance"), {
        statusCode: 400,
      });
    }
  } catch (err: any) {
    if (err?.statusCode === 400) throw err;
    throw Object.assign(
      new Error("Sender has no token account for this mint"),
      { statusCode: 400 },
    );
  }

  const memo = encodeStakeMemo(term.id, term.days);
  const ixs: TransactionInstruction[] = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: GAS_CU_LIMIT }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: GAS_CU_PRICE }),
  ];

  const destInfo = await connection.getAccountInfo(toAta);
  if (!destInfo) {
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        relayer.publicKey,
        toAta,
        treasury,
        mint,
        tokenProgram,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }

  ixs.push(
    createTransferCheckedInstruction(
      fromAta,
      mint,
      toAta,
      from,
      amount,
      mintAccount.decimals,
      [],
      tokenProgram,
    ),
    memoIx(memo),
  );

  const tx = new Transaction().add(...ixs);
  tx.feePayer = relayer.publicKey;
  tx.recentBlockhash = (
    await connection.getLatestBlockhash("confirmed")
  ).blockhash;

  const serialized = tx.serialize({
    requireAllSignatures: false,
    verifySignatures: false,
  });

  return {
    transaction: Buffer.from(serialized).toString("base64"),
    feePayer: relayer.publicKey.toBase58(),
    memo,
  };
}

async function resolveTokenProgram(
  connection: ReturnType<typeof getConnection>,
  mint: PublicKey,
) {
  const info = await connection.getAccountInfo(mint);
  if (!info) {
    throw Object.assign(new Error("Stake mint not found on chain"), {
      statusCode: 400,
    });
  }
  if (info.owner.equals(TOKEN_2022_PROGRAM_ID)) return TOKEN_2022_PROGRAM_ID;
  return TOKEN_PROGRAM_ID;
}

function findStakeMemo(tx: Transaction): string | null {
  for (const ix of tx.instructions) {
    if (!ix.programId.equals(MEMO_PROGRAM_ID)) continue;
    try {
      return Buffer.from(ix.data).toString("utf8");
    } catch {
      return null;
    }
  }
  return null;
}

export async function submitStakeDeposit(
  transactionBase64: string,
): Promise<{
  signature: string;
  explorer: string;
  deposit: StakeDeposit;
}> {
  if (!stakingEnabled()) {
    throw Object.assign(new Error("Staking is disabled"), { statusCode: 503 });
  }
  const treasury = requireTreasury();
  const mint = new PublicKey(STAKING_MINT);

  let tx: Transaction;
  try {
    tx = Transaction.from(Buffer.from(transactionBase64, "base64"));
  } catch {
    throw Object.assign(new Error("Invalid transaction encoding"), {
      statusCode: 400,
    });
  }

  const relayer = loadRelayerKeypair();
  const parsed = assertSponsoredTransferTx(tx, relayer, {
    skipMintAllowlist: true,
  });

  if (!parsed.mint.equals(mint)) {
    throw Object.assign(
      new Error("Stake deposit mint must be $GHOSTLHQ"),
      { statusCode: 400 },
    );
  }

  const connection = getConnection();
  const tokenProgram = await resolveTokenProgram(connection, mint);
  const expectedAta = getAssociatedTokenAddressSync(
    mint,
    treasury,
    false,
    tokenProgram,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  if (!parsed.destAta.equals(expectedAta)) {
    throw Object.assign(
      new Error("Stake deposit destination must be the staking treasury ATA"),
      { statusCode: 400 },
    );
  }

  const memoRaw = findStakeMemo(tx);
  if (!memoRaw) {
    throw Object.assign(new Error("Missing stake memo"), { statusCode: 400 });
  }
  const memo = parseStakeMemo(memoRaw);
  if (!memo) {
    throw Object.assign(new Error("Invalid stake memo"), { statusCode: 400 });
  }
  const term = getTerm(memo.termId);

  // Extract amount from TransferChecked
  const transferIx = tx.instructions.find(
    (ix) =>
      (ix.programId.equals(TOKEN_PROGRAM_ID) ||
        ix.programId.equals(TOKEN_2022_PROGRAM_ID)) &&
      ix.data[0] === 12,
  );
  if (!transferIx || transferIx.data.length < 9) {
    throw Object.assign(new Error("Malformed TransferChecked"), {
      statusCode: 400,
    });
  }
  const amountRaw = readU64LE(Buffer.from(transferIx.data), 1);
  if (amountRaw <= 0n) {
    throw Object.assign(new Error("Transfer amount must be positive"), {
      statusCode: 400,
    });
  }

  // Soft CU headroom already enforced in assertSponsoredTransferTx;
  // keep priority fee within known max (also checked there).
  void GAS_CU_LIMIT_MAX;
  void GAS_CU_PRICE_MAX;

  const mintAccount = await getMint(connection, mint, "confirmed", tokenProgram);
  const depositedAt = new Date();
  const unlockAt = new Date(
    depositedAt.getTime() + term.days * 24 * 60 * 60 * 1000,
  );

  tx.partialSign(relayer);
  const raw = tx.serialize();
  const signature = await connection.sendRawTransaction(raw, {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });
  await connection.confirmTransaction(signature, "confirmed");

  const existing = deposits.find((d) => d.signature === signature);
  if (existing) {
    return {
      signature,
      explorer: explorerTx(signature, loadConfig().cluster),
      deposit: existing,
    };
  }

  const deposit: StakeDeposit = {
    signature,
    wallet: parsed.from.toBase58(),
    amountRaw: amountRaw.toString(),
    amountUi: formatUiAmount(amountRaw, mintAccount.decimals),
    decimals: mintAccount.decimals,
    termId: term.id,
    termDays: term.days,
    apyPercent: term.apyPercent,
    depositedAt: depositedAt.toISOString(),
    unlockAt: unlockAt.toISOString(),
    mint: mint.toBase58(),
    treasury: treasury.toBase58(),
  };
  deposits.push(deposit);
  saveDeposits();

  return {
    signature,
    explorer: explorerTx(signature, loadConfig().cluster),
    deposit,
  };
}
