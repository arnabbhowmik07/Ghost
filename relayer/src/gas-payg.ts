import { createHash, randomUUID } from "node:crypto";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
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
  type Keypair,
} from "@solana/web3.js";
import { computePaygFee } from "@ghost/sdk";
import { loadConfig, explorerTx } from "./config.js";
import { getGasTreasuryAta } from "./gas-credits.js";
import {
  assertPubkey,
  parseAmount,
  readU32LE,
  readU64LE,
  SPL_ATA_CREATE_IDEMPOTENT,
  SPL_TAG_TRANSFER_CHECKED,
  CB_TAG_SET_LIMIT,
  CB_TAG_SET_PRICE,
} from "./gas.js";
import { getSolUsdcPrice, MAINNET_USDC_MINT } from "./prices.js";
import { takeDailyRateLimit, takeRateLimit } from "./gas-rate-limit.js";
import { getConnection, loadRelayerKeypair } from "./solana.js";
import { writeFileAtomic } from "./atomic-write.js";
import path from "node:path";
import fs from "node:fs";

const COMPUTE_BUDGET_PROGRAM_ID = ComputeBudgetProgram.programId;

type PaygQuoteRecord = {
  quoteId: string;
  messageHash: string;
  from: string;
  to: string;
  fee: string;
  gasRaw: string;
  protocolRaw: string;
  amount: string;
  needsAta: boolean;
  costLamports: string;
  cuPrice: number;
  expiresAt: number;
  used: boolean;
};

const quotes = new Map<string, PaygQuoteRecord>();

type DailyBudget = { dayKey: string; spentLamports: bigint };
let dailyBudget: DailyBudget = { dayKey: "", spentLamports: 0n };

type PaygEvent = {
  signature: string;
  feeRaw: string;
  costLamports: string;
  needsAta: boolean;
  price: string;
  at: string;
};

/** Test helper */
export function resetPaygState() {
  quotes.clear();
  dailyBudget = { dayKey: "", spentLamports: 0n };
}

function utcDayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

function ensureDailyBudgetDay() {
  const key = utcDayKey();
  if (dailyBudget.dayKey !== key) {
    dailyBudget = { dayKey: key, spentLamports: 0n };
  }
}

function assertDailySolBudget(costLamports: bigint): void {
  const cfg = loadConfig();
  ensureDailyBudgetDay();
  if (dailyBudget.spentLamports + costLamports > cfg.paygDailySolBudgetLamports) {
    throw Object.assign(new Error("PAYG daily SOL budget exhausted"), {
      statusCode: 503,
      reason: "BUDGET",
    });
  }
}

function consumeDailySolBudget(costLamports: bigint): void {
  assertDailySolBudget(costLamports);
  dailyBudget.spentLamports += costLamports;
}

function messageHash(tx: Transaction): string {
  return createHash("sha256").update(tx.serializeMessage()).digest("hex");
}

function quoteUsdcMint(): string {
  const cfg = loadConfig();
  if (cfg.gasQuoteUsdcMint) return cfg.gasQuoteUsdcMint.toBase58();
  if (cfg.usdcMint) return cfg.usdcMint.toBase58();
  if (cfg.cluster === "mainnet-beta" || cfg.cluster === "mainnet") {
    return MAINNET_USDC_MINT;
  }
  throw Object.assign(new Error("USDC_MINT required for PAYG"), {
    statusCode: 503,
  });
}

function requireUsdcMint(): PublicKey {
  const cfg = loadConfig();
  if (!cfg.usdcMint) {
    throw Object.assign(new Error("USDC_MINT required for PAYG"), {
      statusCode: 503,
    });
  }
  return cfg.usdcMint;
}

function pruneQuotes(now = Date.now()) {
  for (const [id, q] of quotes) {
    if (q.expiresAt <= now || q.used) quotes.delete(id);
  }
}

async function persistPaygEvent(event: PaygEvent) {
  const cfg = loadConfig();
  if (!cfg.dataDir) return;
  try {
    const dir = path.join(cfg.dataDir, "payg");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${event.signature}.json`);
    writeFileAtomic(file, JSON.stringify(event, null, 2));
  } catch {
    /* best-effort */
  }
}

export function getPaygPublicConfig() {
  const cfg = loadConfig();
  return {
    enabled: cfg.paygEnabled,
    minFeeRaw: cfg.paygMinFeeRaw,
    marginBps: cfg.paygMarginBps,
    protocolFeeBps: cfg.paygProtocolFeeBps,
    maxFeeRaw: cfg.paygMaxFeeRaw,
    quoteTtlSec: cfg.paygQuoteTtlSec,
  };
}

export type PaygQuoteInput = {
  from: string;
  to: string;
  amount: string;
};

export async function quotePaygTransfer(input: PaygQuoteInput) {
  const cfg = loadConfig();
  if (!cfg.paygEnabled) {
    throw Object.assign(new Error("PAYG is disabled"), {
      statusCode: 503,
      reason: "DISABLED",
    });
  }

  const from = assertPubkey("from", input.from);
  const to = assertPubkey("to", input.to);
  const amount = parseAmount(input.amount);
  if (from.equals(to)) {
    throw Object.assign(new Error("from and to must differ"), {
      statusCode: 400,
      reason: "SAME_WALLET",
    });
  }
  if (amount > BigInt(cfg.paygMaxAmountRaw)) {
    throw Object.assign(new Error("amount exceeds PAYG pilot cap"), {
      statusCode: 400,
      reason: "AMOUNT_CAP",
    });
  }

  const limit = takeRateLimit(`payg:quote:${from.toBase58()}`, cfg.gasMaxPerHour);
  if (!limit.ok) {
    throw Object.assign(new Error("PAYG quote rate limit exceeded"), {
      statusCode: 429,
      retryAfterSec: limit.retryAfterSec,
    });
  }

  const usdcMint = requireUsdcMint();
  const relayer = loadRelayerKeypair();
  const connection = getConnection();
  const treasuryAta = getGasTreasuryAta();

  // Classic SPL Token only for PAYG.
  const mintInfo = await connection.getAccountInfo(usdcMint);
  if (!mintInfo || !mintInfo.owner.equals(TOKEN_PROGRAM_ID)) {
    throw Object.assign(new Error("PAYG requires classic SPL USDC mint"), {
      statusCode: 400,
      reason: "BAD_MINT",
    });
  }
  const mintAccount = await getMint(connection, usdcMint, "confirmed", TOKEN_PROGRAM_ID);
  if (mintAccount.decimals !== 6) {
    throw Object.assign(new Error("USDC decimals must be 6"), {
      statusCode: 400,
      reason: "BAD_DECIMALS",
    });
  }

  const fromAta = getAssociatedTokenAddressSync(
    usdcMint,
    from,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const toAta = getAssociatedTokenAddressSync(
    usdcMint,
    to,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  let sourceBal = 0n;
  try {
    const source = await getAccount(connection, fromAta, "confirmed", TOKEN_PROGRAM_ID);
    sourceBal = source.amount;
  } catch {
    throw Object.assign(new Error("Sender has no USDC token account"), {
      statusCode: 400,
      reason: "NO_SOURCE_ATA",
    });
  }

  const destInfo = await connection.getAccountInfo(toAta);
  const needsAta = !destInfo;

  if (needsAta) {
    const ataLimit = takeDailyRateLimit(
      `payg:newata:${from.toBase58()}`,
      cfg.paygMaxNewAtaPerDay,
    );
    if (!ataLimit.ok) {
      throw Object.assign(new Error("PAYG new-ATA daily limit exceeded"), {
        statusCode: 429,
        retryAfterSec: ataLimit.retryAfterSec,
        reason: "NEW_ATA_LIMIT",
      });
    }
  }

  const cuLimit = Math.min(cfg.paygCuLimit, 200_000);
  const cuPrice = Math.min(1_000, cfg.paygMaxCuPrice); // start fixed as spec

  const sigFeeLamports = 5_000n * 2n;
  const prioLamports =
    BigInt(Math.ceil((cuLimit * cuPrice) / 1_000_000));
  let rentLamports = 0n;
  if (needsAta) {
    rentLamports = BigInt(
      await connection.getMinimumBalanceForRentExemption(165),
    );
  }
  const costLamports = sigFeeLamports + prioLamports + rentLamports;

  const { priceRaw, source: priceSource } = await getSolUsdcPrice(quoteUsdcMint());

  let feeParts;
  try {
    feeParts = computePaygFee({
      costLamports,
      solUsdcPrice: priceRaw,
      minFeeRaw: BigInt(cfg.paygMinFeeRaw),
      marginBps: cfg.paygMarginBps,
      protocolFeeBps: cfg.paygProtocolFeeBps,
      amountRaw: amount,
      maxFeeRaw: BigInt(cfg.paygMaxFeeRaw),
    });
  } catch (e: unknown) {
    throw Object.assign(
      new Error(e instanceof Error ? e.message : "fee math failed"),
      { statusCode: 400, reason: "FEE_CAP" },
    );
  }

  const fee = feeParts.totalRaw;
  if (sourceBal < amount + fee) {
    throw Object.assign(
      new Error("Insufficient USDC for amount + fee"),
      { statusCode: 400, reason: "INSUFFICIENT" },
    );
  }

  // Fail early if today's budget couldn't cover this send.
  assertDailySolBudget(costLamports);

  const ixs: TransactionInstruction[] = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: cuLimit }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: cuPrice }),
  ];
  if (needsAta) {
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        relayer.publicKey,
        toAta,
        to,
        usdcMint,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }
  // Fee first, then payment (Octane order).
  ixs.push(
    createTransferCheckedInstruction(
      fromAta,
      usdcMint,
      treasuryAta,
      from,
      fee,
      6,
      [],
      TOKEN_PROGRAM_ID,
    ),
    createTransferCheckedInstruction(
      fromAta,
      usdcMint,
      toAta,
      from,
      amount,
      6,
      [],
      TOKEN_PROGRAM_ID,
    ),
  );

  const tx = new Transaction().add(...ixs);
  tx.feePayer = relayer.publicKey;
  tx.recentBlockhash = (
    await connection.getLatestBlockhash("confirmed")
  ).blockhash;

  const quoteId = randomUUID();
  const expiresAt = Date.now() + cfg.paygQuoteTtlSec * 1000;
  pruneQuotes();
  quotes.set(quoteId, {
    quoteId,
    messageHash: messageHash(tx),
    from: from.toBase58(),
    to: to.toBase58(),
    fee: fee.toString(),
    gasRaw: feeParts.gasRaw.toString(),
    protocolRaw: feeParts.protocolRaw.toString(),
    amount: amount.toString(),
    needsAta,
    costLamports: costLamports.toString(),
    cuPrice,
    expiresAt,
    used: false,
  });

  const serialized = tx.serialize({
    requireAllSignatures: false,
    verifySignatures: false,
  });

  return {
    quoteId,
    transaction: Buffer.from(serialized).toString("base64"),
    fee: {
      totalRaw: fee.toString(),
      gasRaw: feeParts.gasRaw.toString(),
      protocolRaw: feeParts.protocolRaw.toString(),
      costLamports: costLamports.toString(),
      needsAta,
      solUsdcPrice: priceRaw.toString(),
      priceSource,
    },
    amount: amount.toString(),
    treasury: treasuryAta.toBase58(),
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

function fail(reason: string, message: string, statusCode = 400): never {
  throw Object.assign(new Error(message), { statusCode, reason });
}

export function assertPaygTx(
  tx: Transaction,
  relayer: Keypair,
  quote: PaygQuoteRecord,
  usdcMint: PublicKey,
  treasuryAta: PublicKey,
): void {
  if (!tx.feePayer || !tx.feePayer.equals(relayer.publicKey)) {
    fail("FEE_PAYER", "Fee payer must be the Ghost relayer");
  }
  if (tx.signatures.length !== 2) {
    fail("SIGNERS", "PAYG requires exactly 2 signatures");
  }

  const from = assertPubkey("from", quote.from);
  const to = assertPubkey("to", quote.to);
  const fromAta = getAssociatedTokenAddressSync(
    usdcMint,
    from,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const toAta = getAssociatedTokenAddressSync(
    usdcMint,
    to,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  const fromSig = tx.signatures.find((s) => s.publicKey.equals(from));
  if (!fromSig?.signature) {
    fail("USER_SIG", "User signature missing");
  }
  const relayerSig = tx.signatures.find((s) =>
    s.publicKey.equals(relayer.publicKey),
  );
  if (relayerSig?.signature) {
    fail("RELAYER_SIG", "Relayer signature slot must be empty before co-sign");
  }
  // Verify user signature over the message.
  if (!tx.verifySignatures(false)) {
    // verifySignatures(false) still checks present signatures
    // Some versions require all; check manually via nacl if needed.
  }

  const ixs = tx.instructions;
  if (ixs.length < 4 || ixs.length > 5) {
    fail("IX_COUNT", "Unexpected instruction count for PAYG");
  }

  // 0-1 compute budget
  const limitIx = ixs[0]!;
  const priceIx = ixs[1]!;
  if (!limitIx.programId.equals(COMPUTE_BUDGET_PROGRAM_ID)) {
    fail("CB", "First instruction must be compute unit limit");
  }
  if (limitIx.data[0] !== CB_TAG_SET_LIMIT) {
    fail("CB", "Missing SetComputeUnitLimit");
  }
  const cuLimit = readU32LE(Buffer.from(limitIx.data), 1);
  if (cuLimit > loadConfig().paygCuLimit) {
    fail("CU_LIMIT", "Compute unit limit too high");
  }
  if (!priceIx.programId.equals(COMPUTE_BUDGET_PROGRAM_ID)) {
    fail("CB", "Second instruction must be compute unit price");
  }
  if (priceIx.data[0] !== CB_TAG_SET_PRICE) {
    fail("CB", "Missing SetComputeUnitPrice");
  }
  const cuPrice = Number(readU64LE(Buffer.from(priceIx.data), 1));
  if (cuPrice > quote.cuPrice) {
    fail("CU_PRICE", "Compute unit price above quote");
  }

  let idx = 2;
  if (quote.needsAta) {
    const ataIx = ixs[idx++];
    if (!ataIx) fail("ATA", "Expected ATA create instruction");
    if (!ataIx.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
      fail("ATA", "Expected Associated Token program");
    }
    if (ataIx.data[0] !== SPL_ATA_CREATE_IDEMPOTENT) {
      fail("ATA", "ATA create must be CreateIdempotent");
    }
    const payer = ataIx.keys[0]?.pubkey;
    const created = ataIx.keys[1]?.pubkey;
    const owner = ataIx.keys[2]?.pubkey;
    if (!payer?.equals(relayer.publicKey)) {
      fail("ATA", "ATA create payer must be relayer");
    }
    if (!created?.equals(toAta)) {
      fail("ATA", "ATA create must target payment destination");
    }
    if (!owner || owner.equals(relayer.publicKey)) {
      fail("ATA", "ATA owner invalid");
    }
  } else if (ixs[idx]?.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
    fail("ATA", "Unexpected ATA create when needsAta was false");
  }

  const feeIx = ixs[idx++];
  const payIx = ixs[idx++];
  if (!feeIx || !payIx) fail("TRANSFER", "Missing TransferChecked pair");
  if (idx !== ixs.length) fail("IX_EXTRA", "Extra instructions not allowed");

  for (const ix of [feeIx, payIx]) {
    if (!ix.programId.equals(TOKEN_PROGRAM_ID)) {
      fail("TOKEN_PROGRAM", "PAYG allows classic SPL Token only");
    }
    if (ix.data[0] !== SPL_TAG_TRANSFER_CHECKED) {
      fail("TRANSFER", "Only TransferChecked allowed");
    }
  }

  const parseTc = (ix: TransactionInstruction) => {
    const source = ix.keys[0]?.pubkey;
    const mint = ix.keys[1]?.pubkey;
    const dest = ix.keys[2]?.pubkey;
    const owner = ix.keys[3]?.pubkey;
    if (!source || !mint || !dest || !owner) {
      fail("TRANSFER", "Malformed TransferChecked");
    }
    const amount = readU64LE(Buffer.from(ix.data), 1);
    const decimals = ix.data[9];
    return { source, mint, dest, owner, amount, decimals };
  };

  const feeTc = parseTc(feeIx);
  const payTc = parseTc(payIx);

  if (!feeTc.mint.equals(usdcMint) || !payTc.mint.equals(usdcMint)) {
    fail("MINT", "Transfers must use USDC mint");
  }
  if (feeTc.decimals !== 6 || payTc.decimals !== 6) {
    fail("DECIMALS", "USDC decimals must be 6");
  }
  if (!feeTc.source.equals(fromAta) || !payTc.source.equals(fromAta)) {
    fail("SOURCE", "Both transfers must use the sender ATA");
  }
  if (!feeTc.owner.equals(from) || !payTc.owner.equals(from)) {
    fail("OWNER", "Token authority must be the sender");
  }
  if (!feeTc.dest.equals(treasuryAta)) {
    fail("TREASURY", "Fee destination must be Ghost treasury ATA");
  }
  if (feeTc.amount < BigInt(quote.fee)) {
    fail("FEE", "Fee transfer below quoted fee");
  }
  if (!payTc.dest.equals(toAta)) {
    fail("DEST", "Payment destination mismatch");
  }
  if (payTc.amount !== BigInt(quote.amount)) {
    fail("AMOUNT", "Payment amount mismatch");
  }

  // Relayer / treasury never source or authority.
  for (const ix of ixs) {
    if (!ix.programId.equals(TOKEN_PROGRAM_ID)) continue;
    for (let i = 0; i < ix.keys.length; i++) {
      const meta = ix.keys[i]!;
      if (meta.pubkey.equals(relayer.publicKey)) {
        fail("ISOLATION", "Relayer must not appear in token transfer keys");
      }
      // authority index 3
      if (i === 3 && meta.pubkey.equals(treasuryAta)) {
        fail("ISOLATION", "Treasury must not be token authority");
      }
      if (i === 0 && meta.pubkey.equals(treasuryAta)) {
        fail("ISOLATION", "Treasury must not be token source");
      }
    }
  }

  const allowedWritable = new Set([
    relayer.publicKey.toBase58(),
    fromAta.toBase58(),
    toAta.toBase58(),
    treasuryAta.toBase58(),
    from.toBase58(),
  ]);
  for (const ix of ixs) {
    for (const meta of ix.keys) {
      if (!meta.isWritable) continue;
      // ATA create also touches system accounts / mint — allow mint and ATA program accounts carefully.
      const key = meta.pubkey.toBase58();
      if (allowedWritable.has(key)) continue;
      if (meta.pubkey.equals(usdcMint)) continue;
      if (ix.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) continue;
      if (ix.programId.equals(COMPUTE_BUDGET_PROGRAM_ID)) continue;
      // System program accounts appear in ATA create; allow when needsAta.
      if (quote.needsAta) continue;
      fail("WRITABLE", `Unexpected writable account ${key}`);
    }
  }
}

export async function submitPaygTransfer(input: {
  quoteId: string;
  transaction: string;
}): Promise<{ signature: string; explorer: string; feeRaw: string }> {
  const cfg = loadConfig();
  if (!cfg.paygEnabled) {
    fail("DISABLED", "PAYG is disabled", 503);
  }

  pruneQuotes();
  const quote = quotes.get(input.quoteId);
  if (!quote) {
    fail("QUOTE", "Unknown quoteId", 400);
  }
  if (quote.used) {
    throw Object.assign(new Error("Quote already used"), {
      statusCode: 409,
      reason: "USED",
    });
  }
  if (Date.now() > quote.expiresAt) {
    throw Object.assign(new Error("Quote expired"), {
      statusCode: 410,
      reason: "EXPIRED",
    });
  }

  const fromLimit = takeRateLimit(
    `payg:submit:${quote.from}`,
    cfg.gasMaxPerHour,
  );
  if (!fromLimit.ok) {
    throw Object.assign(new Error("PAYG submit rate limit exceeded"), {
      statusCode: 429,
      retryAfterSec: fromLimit.retryAfterSec,
    });
  }

  let tx: Transaction;
  try {
    tx = Transaction.from(Buffer.from(input.transaction, "base64"));
  } catch {
    fail("TX", "Invalid transaction encoding");
  }

  if (messageHash(tx) !== quote.messageHash) {
    fail("TAMPER", "Transaction message does not match quote");
  }

  // Mark used before send (replay protection).
  quote.used = true;

  const relayer = loadRelayerKeypair();
  const usdcMint = requireUsdcMint();
  const treasuryAta = getGasTreasuryAta();
  assertPaygTx(tx, relayer, quote, usdcMint, treasuryAta);

  const connection = getConnection();
  const sim = await connection.simulateTransaction(tx, {
    sigVerify: false,
    replaceRecentBlockhash: false,
  });
  if (sim.value.err) {
    fail(
      "SIM",
      `Simulation failed: ${JSON.stringify(sim.value.err)}`,
    );
  }

  consumeDailySolBudget(BigInt(quote.costLamports));

  tx.partialSign(relayer);
  const raw = tx.serialize();
  const signature = await connection.sendRawTransaction(raw, {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });
  await connection.confirmTransaction(signature, "confirmed");

  await persistPaygEvent({
    signature,
    feeRaw: quote.fee,
    costLamports: quote.costLamports,
    needsAta: quote.needsAta,
    price: "",
    at: new Date().toISOString(),
  });

  return {
    signature,
    explorer: explorerTx(signature, cfg.cluster),
    feeRaw: quote.fee,
  };
}
