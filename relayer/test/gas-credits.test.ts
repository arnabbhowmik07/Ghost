import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { createGasNote } from "@ghost/sdk";
import {
  configureGasCredits,
  debitGasNoteFee,
  getCredit,
  getCreditByDepositTx,
  listCredits,
} from "../src/gas-credits.js";

describe("gas credit deposit uniqueness", () => {
  it("finds a credit by deposit tx signature", () => {
    const dir = mkdtempSync(join(tmpdir(), "ghost-gas-credits-"));
    writeFileSync(
      join(dir, "gas-credits.json"),
      JSON.stringify([
        {
          commitment: "aa".repeat(32),
          initialAmount: "1000000",
          remaining: "1000000",
          depositTx: "UsedDepositSig111",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ]),
    );
    configureGasCredits(dir);

    assert.equal(listCredits().length, 1);
    assert.ok(getCreditByDepositTx("UsedDepositSig111"));
    assert.equal(getCreditByDepositTx("UsedDepositSig111")?.commitment, "aa".repeat(32));
    assert.equal(getCreditByDepositTx("  UsedDepositSig111  ")?.depositTx, "UsedDepositSig111");
    assert.equal(getCreditByDepositTx("NeverSeenSig"), undefined);
  });
});

describe("gas credit concurrent debit", () => {
  it("serializes concurrent debits so only one fee is taken", async () => {
    const note = await createGasNote("10000"); // exactly one fee of 0.01 USDC

    const dir = mkdtempSync(join(tmpdir(), "ghost-gas-concurrent-"));
    writeFileSync(
      join(dir, "gas-credits.json"),
      JSON.stringify([
        {
          commitment: note.commitment,
          initialAmount: note.initialAmount,
          remaining: note.initialAmount,
          depositTx: "sig-for-concurrent-test",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]),
    );
    configureGasCredits(dir);

    const results = await Promise.allSettled([
      debitGasNoteFee(note.raw),
      debitGasNoteFee(note.raw),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled").length;
    assert.equal(
      fulfilled,
      1,
      "exactly one concurrent debit should succeed",
    );

    const credit = getCredit(note.commitment);
    assert.ok(credit, "credit record must still exist");
    assert.equal(credit.remaining, "0", "remaining credit must be exhausted");
    assert.equal(
      credit.updatedAt > credit.createdAt,
      true,
      "updatedAt must reflect the debit",
    );
  });
});
