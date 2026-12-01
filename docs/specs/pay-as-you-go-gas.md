# Spec: Pay-as-you-go Ghost Gas (USDC fee taken inside the transfer)

Status: draft for review · Author: Grok Bot for Arnab · Date: 30 Nov 2026
Repo baseline: local clone `arnabbhowmik07/Ghost` @ `d85e519` (partial snapshot of `main` @ `f311224`)

## 1. Summary

Today Ghost Gas is **prepaid**. A funding wallet (X1) tops up USDC and gets a gas note. A spending wallet (X2, 0 SOL) sends that note to `/v1/gas/prepare` → `/v1/gas/submit`, and the relayer debits a flat `GAS_CREDIT_FEE_RAW` (0.01 USDC) from an off-chain ledger.

**Pay-as-you-go (PAYG)** adds a second mode that needs **no note, no top-up and no SOL**. The relayer builds a single transaction where:

- the relayer is the **fee payer** and pays the SOL,
- the user signs once as the **USDC token authority**,
- the transaction contains **two `TransferChecked`s**: `amount` → recipient and `fee` → Ghost treasury ATA.

Solana transactions are atomic: either both transfers land or neither does. The relayer is never left with an unpaid sponsorship, and there is no ledger to debit or refund.

Prior art: Octane (`signWithTokenFee`: the token fee transfer must be the first instruction, nothing may touch the fee payer's accounts, plus simulation, a duplicate-tx cache and same-source throttling; now archived in favor of Kora) and Kora (`[validation]` allowlists for programs and tokens, `allowed_spl_paid_tokens`, a `fee_payer_policy` that blocks the fee payer from acting as transfer source/authority, `price = margin` pricing, `max_signatures`, `allow_durable_transactions = false`, optional Lighthouse balance assertions, rate and usage limits, Prometheus metrics). PAYG is the same pattern, cut down to one use case: USDC → USDC.

## 2. How it works today (what we build on)

| Concern | Where | Notes |
|---|---|---|
| Build sponsored tx | `relayer/src/gas.ts` → `prepareSponsoredTransfer()` | CU limit 200k (`GAS_CU_LIMIT`), CU price 1,000 µlamports (`GAS_CU_PRICE`), optional `createAssociatedTokenAccountIdempotent` paid by relayer, one `TransferChecked`. `feePayer = relayer`, recent blockhash. |
| Validate before co-sign | `gas.ts` → `assertSponsoredTransferTx()` | Allowlist: ComputeBudget (limit/price capped), ≤1 idempotent ATA create (payer = relayer, must be the transfer dest), exactly **one** TransferChecked, relayer not in transfer keys, owner signature present. `MAX_SPONSORED_IXS = 4`. |
| Send | `gas.ts` → `submitSponsoredTransfer()` | Debits note **before** signing, `partialSign(relayer)`, `sendRawTransaction(skipPreflight:false)`, refunds the note on failure. |
| Credits ledger, treasury | `relayer/src/gas-credits.ts` | `getGasTreasuryAta()` = `GAS_TREASURY` or the relayer's USDC ATA (owner = relayer wallet `D2nKfrsQ…6jkr`). `applyProtocolFee()` takes 1% on top-ups. `gasRevenueSummary()` does the accounting. |
| Prices | `relayer/src/prices.ts` → `quoteDepositToUsdc()` | Jupiter lite-api swap quote (WSOL → USDC). Already used to price SOL top-ups. |
| Rate limit | `relayer/src/gas-rate-limit.ts` | In-memory hourly buckets: `prepare:${from}`, `submit:${ip}` (`GAS_MAX_PER_HOUR`=30). |
| Config | `relayer/src/config.ts`, `relayer/.env.example` | `GAS_*` env vars. |
| Routes | `relayer/src/app.ts` | `/v1/gas/config`, `/v1/gas/credits/{quote,deposit,balance}`, `/v1/gas/prepare`, `/v1/gas/submit`, `/v1/withdraw`. |
| Shield 1% fee | `programs/ghost_pool/src/lib.rs` `withdraw` | On-chain `fee = denomination·fee_bps/10000` (1 USDC → 0.01 to `pool.treasury`). Relayer-gated; relayer pays SOL and creates the recipient ATA (`relayer/src/solana.ts` `submitWithdraw`). |
| Frontend | `frontend/lib/gas-credits.ts`, pages `/app/send`, `/app/credits` | **The send/credits pages are not in the local snapshot** (`.cursor/rules/ghost-gas-relayer.mdc` references `frontend/app/app/send/**`). Changes to them must be made against the full repo. |

## 3. User flow

1. The user connects a wallet on `/app/pay` (USDC balance, 0 SOL is fine) and enters recipient + amount.
2. The "Pay gas with" selector shows:
   - **From this transfer (USDC)**: default when there is no gas note with balance.
   - **Ghost Gas credit**: the existing flow.
3. The UI calls `POST /v1/gas/payg/quote` and shows: "Send 10.00 USDC · network fee 0.012 USDC · total 10.012 USDC · quote valid 45 s".
4. The user approves once in the wallet (`signTransaction`, not `signAndSend`).
5. The UI posts the signed tx to `POST /v1/gas/payg/submit`. The relayer re-checks it, co-signs, sends it and returns the signature and explorer link.
6. "Send max" sets `amount = balance − fee` (quote first, then rebuild).

## 4. Transaction layout

Legacy `Transaction`, the same format as today. Versioned/v0 and address lookup tables are not accepted. **The relayer builds the tx and the client only signs.** Exact order:

| # | Instruction | Signer/writable notes |
|---|---|---|
| 0 | `ComputeBudget.setComputeUnitLimit(PAYG_CU_LIMIT)` (~60k is enough for 2 transfers + ATA create; cap 200k) | none |
| 1 | `ComputeBudget.setComputeUnitPrice(µlamports)` (≤ `PAYG_MAX_CU_PRICE`) | none |
| 2 | *(only if the recipient ATA is missing)* `createAssociatedTokenAccountIdempotent(payer=relayer, ata=toAta, owner=to, mint=USDC)` | relayer pays rent, writable |
| 3 | `TransferChecked(fromAta → treasuryAta, mint=USDC, owner=from, fee, decimals=6)` | `from` signs |
| 4 | `TransferChecked(fromAta → toAta, mint=USDC, owner=from, amount, decimals=6)` | `from` signs |

- **Fee payer** = relayer (signature 0). **Signers = exactly 2** (relayer, `from`).
- **Use `TransferChecked`, never plain `Transfer`.** It binds the mint and decimals, so a wrong mint or decimals makes the instruction fail. `assertSponsoredTransferTx` already rejects tag 3.
- The fee transfer goes **before** the payment, as in Octane. This makes it easy to verify and puts it first in explorers. Atomicity makes the order irrelevant for safety.
- `treasuryAta` = `getGasTreasuryAta()`, which must already exist. The relayer never creates its own ATA in a user tx.
- Optional hardening: a Kora-style Lighthouse assertion "fee payer lamports ≥ pre − maxCost". It is only possible because the relayer builds the tx before the user signs. Phase 2.

## 5. Fee quoting

All math is in integers: lamports and USDC base units (6 dp).

```
sigFeeLamports   = 5_000 × 2                                  // relayer + user
prioLamports     = ceil(cuLimit × cuPrice / 1_000_000)
rentLamports     = needsAta ? getMinimumBalanceForRentExemption(165) : 0   // ≈ 2,039,280
costLamports     = sigFeeLamports + prioLamports + rentLamports
costUsdc         = ceil(costLamports × solUsdcPrice / 1e9)     // price in USDC base units per SOL
gasFee           = max(PAYG_MIN_FEE_RAW, ceil(costUsdc × (10_000 + PAYG_MARGIN_BPS) / 10_000))
protocolFee      = floor(amount × PAYG_PROTOCOL_FEE_BPS / 10_000)   // default 150 = 1.5%, see §7
fee              = min(gasFee + protocolFee, PAYG_MAX_FEE_RAW)  // reject quote if capped below cost
```

**Illustration** (SOL = $150; check against the live price):
- Existing recipient ATA: ~10,060 lamports ≈ $0.0015, so the 0.01 USDC minimum applies.
- New recipient ATA: ~2.05M lamports ≈ $0.31, so the fee is ≈ 0.34 USDC with a 10% margin.
- **Rent is about 99% of the cost when an ATA is created.** The UI must say "first send to this address costs ~$0.34".

**Price source.**
- Primary: Jupiter quote WSOL→USDC for 1 SOL via the existing `quoteDepositToUsdc()`, cached 20 s.
- Secondary sanity check: Pyth SOL/USD (Hermes) or Jupiter Price API.
- If the two sources differ by more than 2%, or the price is older than 60 s, **refuse the quote (503)** instead of guessing.
- Round the price **up** (against the user, by a tiny amount) so we never under-recover.

**Priority fee.**
- `getRecentPrioritizationFees` on the accounts touched, p50 clamped to [`GAS_CU_PRICE`, `PAYG_MAX_CU_PRICE`].
- Start with a fixed 1,000 µlamports, as today. At 60k CU that is 60 lamports, which is negligible.

**Expiry.**
- The quote embeds a `recentBlockhash` (valid for ~60–90 s) and an `expiresAt = now + 45 s`.
- The relayer stores `{quoteId, messageHash, from, fee, amount, needsAta, expiresAt}` in a TTL map (in-memory, the same single-instance model as rate limits; Redis if we go multi-instance).
- After expiry, the client must re-quote.

## 6. Relayer validation before co-signing (`/v1/gas/payg/submit`)

Checks run in order and each one rejects with 400 unless noted.

1. **Feature on**, `PAYG_ENABLED=1`. Otherwise 503.
2. **Quote lookup:** `quoteId` exists, has not expired and was **not used before**. Mark it used atomically before sending. This gives replay protection on top of Solana's signature dedupe.
3. **Exact match (main defence).** `sha256(tx.serializeMessage())` must equal the stored `messageHash`. The relayer built the message, so any change (extra ix, other accounts, other amount, other blockhash) fails. The structural checks below are defence in depth for bugs.
4. **Fee payer** = relayer. `tx.signatures.length === 2`. The `from` signature is present and **verifies** (`tx.verifySignatures(false)` on the user's sig). The relayer slot is empty.
5. **Instruction whitelist:** the §4 layout exactly, at 4–5 ixs.
   - Programs ∈ {ComputeBudget, SPL Token (classic only, no Token-2022 for PAYG), Associated Token}.
   - No System, Memo or other programs. No durable-nonce `AdvanceNonce`.
6. **Both transfers:**
   - Both are `TransferChecked` (tag 12).
   - `mint == cfg.usdcMint` (mainnet `EPjF…Dt1v`, devnet `GLfr…qWeCt`), `decimals == 6`.
   - Same source ATA = ATA(`from`, USDC); owner = `from`.
   - Fee dest == `getGasTreasuryAta()`, fee ≥ quoted fee.
   - Payment dest == ATA(`to`) and amount == quoted amount.
7. **Relayer isolation** (Kora `fee_payer_policy` spirit):
   - The relayer pubkey and the treasury ATA must **never** be a source/authority in any token ix.
   - The relayer appears only as fee payer and as ATA-create payer.
   - The writable set = {relayer, fromAta, toAta, treasuryAta, [toAta create accounts]}. Anything else fails.
8. **ATA create**, if present: idempotent tag 1, payer = relayer, ata = payment dest, owner ≠ relayer, `needsAta` was true at quote time.
9. **Compute cap:** CU limit ≤ `PAYG_CU_LIMIT`, CU price ≤ quoted price.
10. **Simulate:** `simulateTransaction(tx, {sigVerify:false, replaceRecentBlockhash:false, accounts:[relayer, treasuryAta, fromAta]})`.
    - It must succeed.
    - The relayer's lamport drop must be ≤ `costLamports` from the quote.
    - The treasury USDC delta must be `+fee`.
    - Then `partialSign(relayer)`, send with `skipPreflight:false`, and confirm.
11. **Rate limits:**
    - Reuse `takeRateLimit` with keys `payg:quote:${from}`, `payg:submit:${from}`, `payg:submit:${ip}`.
    - Add `payg:newata:${from}` per day, since rent is the costly path.
    - Add a **global daily SOL budget** (`PAYG_DAILY_SOL_BUDGET_LAMPORTS`). When it is hit, PAYG returns 503 and prepaid keeps working.

## 7. 1% protocol fee vs gas fee

There are two different fees:

- **Gas fee:** recovers SOL cost plus margin. Always charged in PAYG.
- **Protocol fee (1%):** today it applies to Shield withdrawals (on-chain `fee_bps=100`) and to gas-credit **top-ups** (`GAS_PROTOCOL_FEE_BPS=100`, `applyProtocolFee`). Prepaid **usage** is a flat 0.01 USDC with no percentage.

Recommendation:

- `PAYG_PROTOCOL_FEE_BPS` default **150** (1.5%), intended range 100–200 (1–2%).
- Example: send 10 USDC → recipient gets 10; user is debited 10 + network gas (USDC) + ~0.15 platform.
- Protocol fee is **added to the same fee transfer** (one ix, one number) and broken out in the quote. Cap at `MAX_PROTOCOL_FEE_BPS` (1000).

## 8. Coexistence

**Prepaid credits.**
- `/v1/gas/prepare` and `/v1/gas/submit` are unchanged and still require a `gasNote`.
- PAYG uses new routes, so neither path can be confused for the other.
- UI: prepaid stays on `/app/send` + `/app/credits`; PAYG is only `/app/pay` — no shared toggle.
- Side finding: prepaid charges a flat 0.01 even when the relayer pays ~0.002 SOL of ATA rent, a **loss of ~$0.30 per new recipient**. Consider applying the same `needsAta` rent surcharge to prepaid (open question).

**Shield withdrawals.**
- A fresh Shield recipient wallet has USDC and 0 SOL, which is exactly the PAYG user. It can move funds on with no top-up.
- That is better for privacy than funding a gas note from another wallet: no X1 ↔ X2 deposit link.
- Note: the treasury fee transfer, like the relayer fee payer already does, marks the tx as Ghost-relayed on-chain.

**Could withdrawals pay gas from the withdrawn amount?**
- Partly, already: the on-chain 1% (0.01 USDC on the 1 USDC denomination) goes to `pool.treasury` while the relayer pays SOL.
- But when `submitWithdraw` creates the recipient ATA, rent (~$0.30) far exceeds 0.01, so the relayer loses money.
- A proper fix needs a `relayer_fee` deducted in `ghost_pool::withdraw`, **bound into the ZK proof as a public input** (circuit `circuits/merkle_proof.circom` + new verification key + program upgrade + `validate.ts` publicSignals = [root, nullifierHash, recipient, relayerFee]). Without that binding, a relayer could set any fee.
- This is out of scope for PAYG v1 and listed as Phase 3.
- Short term: require the recipient ATA to exist, or have the frontend suggest a wallet that already holds USDC.

## 9. API changes (`relayer/src/app.ts`)

`GET /v1/gas/config` adds:

```json
{ "payg": { "enabled": true, "minFeeRaw": "10000", "marginBps": 1000,
  "protocolFeeBps": 0, "maxFeeRaw": "1000000", "quoteTtlSec": 45 } }
```

`POST /v1/gas/payg/quote`

```json
// req
{ "from": "<pubkey>", "to": "<pubkey>", "amount": "10000000" }
// res 200
{ "quoteId": "uuid", "transaction": "<base64 unsigned, feePayer=relayer>",
  "fee": { "totalRaw": "12000", "gasRaw": "12000", "protocolRaw": "0",
           "costLamports": "10060", "needsAta": false,
           "solUsdcPrice": "150120000", "priceSource": "jupiter" },
  "amount": "10000000", "treasury": "<ata>", "expiresAt": "2026-11-30T09:00:45Z" }
```

Errors:
- 400: bad input, `from==to`, insufficient balance (`amount + fee > balance`), non-USDC.
- 429: rate limit.
- 503: disabled, stale price or budget exhausted.

`POST /v1/gas/payg/submit`

```json
// req
{ "quoteId": "uuid", "transaction": "<base64 signed by from>" }
// res 200
{ "signature": "...", "explorer": "...", "feeRaw": "12000" }
```

Errors:
- 400: validation (with a reason code).
- 409: quote already used.
- 410: quote expired.
- 429 / 503: as above.

## 10. Code changes

**Relayer**
- `relayer/src/gas-payg.ts` (**new**): `quotePaygTransfer()`, `submitPaygTransfer()`, `assertPaygTx()`, quote TTL store, simulation and budget checks.
- `relayer/src/gas.ts`: export the shared helpers (`assertPubkey`, `parseAmount`, `resolveTokenProgram`, `readU32LE/readU64LE`, ix tag constants) so PAYG reuses them. Leave `assertSponsoredTransferTx` / `MAX_SPONSORED_IXS=4` unchanged; PAYG gets its own validator.
- `relayer/src/prices.ts`: `getSolUsdcPrice()` (Jupiter 1-SOL quote plus a second source, cached, with a staleness/divergence guard).
- `relayer/src/config.ts` + `relayer/.env.example` + `.env.mainnet.example`:
  - `PAYG_ENABLED` (default 0), `PAYG_MIN_FEE_RAW` (10000), `PAYG_MARGIN_BPS` (1000), `PAYG_MAX_FEE_RAW` (1000000), `PAYG_PROTOCOL_FEE_BPS` (150)
  - `PAYG_CU_LIMIT` (60000), `PAYG_MAX_CU_PRICE`, `PAYG_QUOTE_TTL_SEC` (45)
  - `PAYG_DAILY_SOL_BUDGET_LAMPORTS`, `PAYG_MAX_NEW_ATA_PER_DAY`, `PAYG_MAX_AMOUNT_RAW` (pilot cap)
- `relayer/src/gas-rate-limit.ts`: add a daily window variant (or a `windowMs` param).
- `relayer/src/gas-credits.ts`: extend `gasRevenueSummary()` with PAYG totals; persist a small PAYG event log (signature, feeRaw, costLamports, needsAta, price) via `atomic-write.ts` under `DATA_DIR`.
- `relayer/src/app.ts`: the two routes plus `payg` in `/v1/gas/config`.
- `relayer/test/gas-payg.test.ts` (**new**): every rejection in §6, fee math (with and without ATA, min/max caps, stale price), quote reuse/expiry, message-hash tamper. Extend `prices.test.ts`.

**SDK and frontend**
- `sdk/src/fees.ts` (+ `sdk/test/fees.test.ts`): a pure `computePaygFee()` shared by the relayer and the UI for display.
- `frontend/lib/gas-payg.ts` (**new**): `quotePayg()`, `submitPayg()`.
- `frontend/lib/config.ts`: read `payg` from `/v1/gas/config`.
- `/app/pay` page (separate from prepaid `/app/send`): USDC-only form, fee breakdown (amount + gas + platform %), quote countdown, Max, first-send ATA warning.

**Scripts, docs and rules**
- `scripts/e2e_payg_devnet.ts` (**new**).
- `docs/diagrams/payg-flow.mmd` (**new**), `docs/diagrams/fee-treasury.mmd`, `docs/REVENUE.md`, `README.md`, `.cursor/rules/ghost-gas-relayer.mdc`.

## 11. Failure modes and security risks

| Risk | What happens | Mitigation |
|---|---|---|
| **Drain via crafted tx** | Attacker gets the relayer to sign something that moves its SOL/USDC | Message-hash match against the relayer-built tx; whitelist; relayer/treasury never source/authority; simulation lamport-delta check; exactly 2 signers; no System program |
| **Underpriced fee** (SOL pumps, stale price) | Relayer loses on each tx, worst on new-ATA sends | Live price cached ≤20 s, divergence/staleness refusal, round up, margin, 45 s TTL, daily SOL budget, monitor net margin |
| **Price manipulation** | Skewed quote source | Deep SOL/USDC pair (hard to move), second source with 2% divergence check, never price from a thin pool. Overpricing only hurts the user and is capped by `PAYG_MAX_FEE_RAW` |
| **Griefing: tx fails on-chain** | User drains their ATA between simulate and land (e.g. via another sponsor). Relayer pays ~10k lamports and gets no fee | Simulate right before send, per-wallet limits, block wallets with repeated failures, cost is tiny |
| **Rent farming** | Many sends to fresh addresses | Every one pays rent plus margin, so it is not a loss if priced right. Also a per-day new-ATA cap and global budget |
| **Replay / double submit** | Same signed tx submitted twice | `quoteId` single-use, Solana signature dedupe, blockhash expiry |
| **Front-running** | Someone else lands the user-signed tx | It still needs the relayer signature; there is no value to extract. The fee still goes to the treasury |
| **Hot key compromise** | Treasury = relayer wallet, so revenue sits on the hot key | Sweep the treasury ATA to a Squads multisig (`GAS_TREASURY` override already exists); keep low SOL on the relayer |
| **Token-2022 / hooks** | Transfer hooks or fees change behaviour | PAYG is USDC on classic SPL Token only |
| **RPC outage / slow confirm** | Quote expires, user retries | Clear 410 error and re-quote; the client only shows success after confirmation |

## 12. Metrics

**Relayer** (logs plus summary endpoint; Prometheus later):
- Quotes, submits, success rate.
- Rejections by reason code.
- Fee collected (USDC), SOL spent, **net margin per tx** (USD).
- Share of new-ATA sends.
- Price age and divergence.
- Relayer SOL balance (alert below threshold).
- Daily budget used.

**Frontend** (PostHog):
- `payg_quote_shown`, `payg_signed`, `payg_success`, `payg_error{code}`.
- Mode chosen (credit vs PAYG).
- Quote-to-send drop-off.

## 13. Rollout

1. **Devnet** (`PAYG_ENABLED=1` on the hosted devnet relayer, mint `GLfr…`):
   - Unit tests plus `e2e_payg_devnet.ts` covering existing and new ATA, Send max, tamper cases and expiry.
   - Internal dogfooding for 1 week.
2. **Mainnet pilot** (flag on, off by default in the UI unless `?payg=1` or allowlisted wallets):
   - `PAYG_MAX_AMOUNT_RAW` = 100 USDC, `PAYG_DAILY_SOL_BUDGET_LAMPORTS` ≈ 0.5 SOL.
   - New-ATA cap 3/wallet/day, margin 15%.
   - 2 weeks; watch net margin ≥ 0 and the failure rate.
3. **GA:** default PAYG for wallets without credit, lower the margin if the data supports it, and add the Lighthouse assertion.
4. **Phase 3 (separate spec):** a proof-bound `relayer_fee` on Shield withdrawals.

## 14. Open questions

1. What PAYG fee level do we launch with: a minimum of 0.01 USDC + 10% margin, or a round flat 0.02?
2. Is the 1% protocol fee off for PAYG (recommended), or a smaller bps?
3. Should prepaid also charge the new-ATA rent surcharge, since it currently loses ~$0.30 per new recipient?
4. Move the treasury off the relayer hot wallet to a Squads multisig before the mainnet pilot?
5. Should we support other fee tokens (USDT, BONK) later, or keep USDC only?
6. Should we run a single relayer instance (in-memory quotes/limits) or add Redis now?
7. Should we adopt Kora directly (Rust, JSON-RPC) instead of extending our Fastify relayer? Extending is less work for this one flow and keeps the gas-note logic in one place. Kora is worth reconsidering if we add arbitrary-program sponsorship.
