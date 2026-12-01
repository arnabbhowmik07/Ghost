import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it, beforeEach } from "node:test";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  ComputeBudgetProgram,
  Keypair,
  Transaction,
} from "@solana/web3.js";
import { computePaygFee } from "@ghost/sdk";
import {
  assertPaygTx,
  getPaygPublicConfig,
  resetPaygState,
} from "../src/gas-payg.js";
import { resetRateLimits } from "../src/gas-rate-limit.js";
import { resetSolUsdcPriceCache } from "../src/prices.js";

const USDC = Keypair.generate().publicKey;

function buildPaygTx(opts?: {
  needsAta?: boolean;
  fee?: bigint;
  amount?: bigint;
  cuLimit?: number;
  cuPrice?: number;
  feePayerIsRelayer?: boolean;
  skipUserSig?: boolean;
  preSignRelayer?: boolean;
}) {
  const relayer = Keypair.generate();
  const from = Keypair.generate();
  const to = Keypair.generate();
  const fee = opts?.fee ?? 10_000n;
  const amount = opts?.amount ?? 1_000_000n;
  const needsAta = opts?.needsAta ?? false;
  const cuLimit = opts?.cuLimit ?? 60_000;
  const cuPrice = opts?.cuPrice ?? 1_000;

  const fromAta = getAssociatedTokenAddressSync(
    USDC,
    from.publicKey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const toAta = getAssociatedTokenAddressSync(
    USDC,
    to.publicKey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const treasuryAta = getAssociatedTokenAddressSync(
    USDC,
    relayer.publicKey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  const ixs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: cuLimit }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: cuPrice }),
  ];
  if (needsAta) {
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        relayer.publicKey,
        toAta,
        to.publicKey,
        USDC,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }
  ixs.push(
    createTransferCheckedInstruction(
      fromAta,
      USDC,
      treasuryAta,
      from.publicKey,
      fee,
      6,
      [],
      TOKEN_PROGRAM_ID,
    ),
    createTransferCheckedInstruction(
      fromAta,
      USDC,
      toAta,
      from.publicKey,
      amount,
      6,
      [],
      TOKEN_PROGRAM_ID,
    ),
  );

  const tx = new Transaction().add(...ixs);
  tx.feePayer =
    opts?.feePayerIsRelayer === false ? from.publicKey : relayer.publicKey;
  tx.recentBlockhash = "11111111111111111111111111111111";
  if (!opts?.skipUserSig) tx.partialSign(from);
  if (opts?.preSignRelayer) tx.partialSign(relayer);

  const messageHash = createHash("sha256")
    .update(tx.serializeMessage())
    .digest("hex");

  const quote = {
    quoteId: "q1",
    messageHash,
    from: from.publicKey.toBase58(),
    to: to.publicKey.toBase58(),
    fee: fee.toString(),
    gasRaw: fee.toString(),
    protocolRaw: "0",
    amount: amount.toString(),
    needsAta,
    costLamports: "10060",
    cuPrice,
    expiresAt: Date.now() + 60_000,
    used: false,
  };

  return { tx, relayer, from, to, treasuryAta, quote, messageHash };
}

describe("PAYG public config", () => {
  it("exposes disabled defaults", () => {
    delete process.env.PAYG_ENABLED;
    const cfg = getPaygPublicConfig();
    assert.equal(cfg.enabled, false);
    assert.equal(cfg.minFeeRaw, process.env.PAYG_MIN_FEE_RAW || "10000");
    assert.ok(cfg.quoteTtlSec > 0);
  });
});

describe("PAYG fee math (shared with SDK)", () => {
  beforeEach(() => {
    resetPaygState();
    resetRateLimits();
    resetSolUsdcPriceCache();
  });

  it("applies minimum fee for tiny lamport cost", () => {
    const out = computePaygFee({
      costLamports: 10_060n,
      solUsdcPrice: 150_000_000n,
      minFeeRaw: 10_000n,
      marginBps: 1000,
      protocolFeeBps: 0,
      amountRaw: 5_000_000n,
      maxFeeRaw: 1_000_000n,
    });
    assert.equal(out.totalRaw, 10_000n);
  });

  it("rejects under-recovery from max fee cap", () => {
    assert.throws(() =>
      computePaygFee({
        costLamports: 2_000_000n,
        solUsdcPrice: 150_000_000n,
        minFeeRaw: 10_000n,
        marginBps: 1000,
        protocolFeeBps: 0,
        amountRaw: 1_000_000n,
        maxFeeRaw: 100n,
      }),
    );
  });
});

describe("assertPaygTx", () => {
  beforeEach(() => {
    process.env.PAYG_CU_LIMIT = "60000";
  });

  it("accepts a fee+payment TransferChecked pair", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx();
    assertPaygTx(tx, relayer, quote, USDC, treasuryAta);
  });

  it("accepts needsAta create before fee transfer", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({ needsAta: true });
    assertPaygTx(tx, relayer, quote, USDC, treasuryAta);
  });

  it("rejects wrong fee payer", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({
      feePayerIsRelayer: false,
    });
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /Fee payer/,
    );
  });

  it("rejects missing user signature", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({
      skipUserSig: true,
    });
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /signature|SIGNERS|USER_SIG/i,
    );
  });

  it("rejects pre-signed relayer slot", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({
      preSignRelayer: true,
    });
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /Relayer signature/,
    );
  });

  it("rejects fee below quote", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({ fee: 5_000n });
    quote.fee = "10000";
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /Fee transfer below/,
    );
  });

  it("rejects unexpected ATA when needsAta is false", () => {
    const built = buildPaygTx({ needsAta: true });
    built.quote.needsAta = false;
    assert.throws(
      () =>
        assertPaygTx(built.tx, built.relayer, built.quote, USDC, built.treasuryAta),
      /Unexpected ATA/,
    );
  });

  it("rejects CU price above quote", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({ cuPrice: 5_000 });
    quote.cuPrice = 1_000;
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /Compute unit price/,
    );
  });

  it("rejects amount mismatch", () => {
    const { tx, relayer, quote, treasuryAta } = buildPaygTx({
      amount: 2_000_000n,
    });
    quote.amount = "1000000";
    assert.throws(
      () => assertPaygTx(tx, relayer, quote, USDC, treasuryAta),
      /Payment amount/,
    );
  });
});
