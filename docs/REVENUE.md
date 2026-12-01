# Ghost revenue surfaces

## Prepaid Ghost Gas

- Deposit protocol fee on credit top-up (bps on credited USDC).
- Flat `GAS_CREDIT_FEE_RAW` (default 0.01 USDC) debited from the gas note per sponsored send.
- Relayer pays SOL (base fee + priority + optional ATA rent) from its own balance.

## Pay USDC (PAYG) — separate feature

- Enabled only when `PAYG_ENABLED=1`. UI `/app/pay` (not `/app/send`).
- User wants to send N USDC → debit **N + network gas (USDC) + 1–2% platform** in one tx.
- Fee = gas recovery (`computePaygFee`: SOL cost × SOL/USDC × margin, floored by `PAYG_MIN_FEE_RAW`) + `PAYG_PROTOCOL_FEE_BPS` (default **150** = 1.5%).
- Caps: `PAYG_MAX_FEE_RAW`, daily SOL budget, new-ATA/day, max amount.

## Ghost Shield

- Fixed 1 USDC pool withdraw fee (`fee_bps`, typically 100 = 1%).

See also: `docs/diagrams/fee-treasury.mmd`, `docs/specs/pay-as-you-go-gas.md`.
