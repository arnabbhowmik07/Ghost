import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computePaygFee, computePayout } from "../src/fees.js";

describe("computePayout", () => {
  it("applies 1% shield fee on 1 USDC", () => {
    const { fee, payout } = computePayout(1_000_000n, 100);
    assert.equal(fee, 10_000n);
    assert.equal(payout, 990_000n);
  });
});

describe("computePaygFee", () => {
  const price = 150_000_000n; // $150 / SOL in USDC base units

  it("hits the minimum fee when cost is tiny (existing ATA)", () => {
    const out = computePaygFee({
      costLamports: 10_060n,
      solUsdcPrice: price,
      minFeeRaw: 10_000n,
      marginBps: 1000,
      protocolFeeBps: 0,
      amountRaw: 10_000_000n,
      maxFeeRaw: 1_000_000n,
    });
    assert.equal(out.totalRaw, 10_000n);
    assert.equal(out.gasRaw, 10_000n);
    assert.equal(out.protocolRaw, 0n);
  });

  it("prices new-ATA rent with margin", () => {
    const out = computePaygFee({
      costLamports: 2_049_340n,
      solUsdcPrice: price,
      minFeeRaw: 10_000n,
      marginBps: 1000,
      protocolFeeBps: 0,
      amountRaw: 10_000_000n,
      maxFeeRaw: 1_000_000n,
    });
    // costUsdc ≈ ceil(2049340 * 150e6 / 1e9) = 307401
    // gas = ceil(307401 * 1.1) = 338142
    assert.ok(out.totalRaw > 300_000n);
    assert.ok(out.totalRaw < 400_000n);
    assert.equal(out.protocolRaw, 0n);
  });

  it("adds protocol bps into the same fee", () => {
    const out = computePaygFee({
      costLamports: 10_060n,
      solUsdcPrice: price,
      minFeeRaw: 10_000n,
      marginBps: 1000,
      protocolFeeBps: 100,
      amountRaw: 10_000_000n,
      maxFeeRaw: 1_000_000n,
    });
    assert.equal(out.protocolRaw, 100_000n); // 1% of 10 USDC
    assert.equal(out.totalRaw, 110_000n);
  });

  it("rejects when max fee would under-recover", () => {
    assert.throws(
      () =>
        computePaygFee({
          costLamports: 2_049_340n,
          solUsdcPrice: price,
          minFeeRaw: 10_000n,
          marginBps: 1000,
          protocolFeeBps: 0,
          amountRaw: 10_000_000n,
          maxFeeRaw: 1_000n,
        }),
      /under-recover/,
    );
  });
});
