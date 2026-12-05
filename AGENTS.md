# Ghost - agent context

## One-sentence pitch

**Ghost Gas (prepaid):** X1 prepays USDC for gas credits (gas note). X2 signs token transfers with **0 SOL**; Ghost pays the fee and **debits the note**. **Pay USDC (separate):** no note - send N USDC, debit N + gas + 1–2% in the same tx (`PAYG_ENABLED=1`, UI `/app/pay`).

## Mainnet

`.env.mainnet.example` + `npm run mainnet:preflight`. Circle USDC mint. Paid RPC required. Shield UI is off (`NEXT_PUBLIC_SHIELD_ENABLED=false`).

## Flow

```
X1 ── USDC top-up ──► Ghost treasury + gas note (ghost-gas:v1:…)
X2 + gas note ── sign SPL transfer ──► A1
                 Ghost feePayer pays SOL, debit note
```

## APIs / UI

| Piece | Path |
|---|---|
| Top up | `POST /v1/gas/credits/deposit`, UI `/app/credits` |
| Sponsor | `POST /v1/gas/prepare` + `/v1/gas/submit` (both need `gasNote`), UI `/app/send` |
| Pay USDC | `POST /v1/gas/payg/quote` + `/submit`, UI `/app/pay` (off by default; not linked to Send) |
| Stake | `GET /v1/staking/config`, `POST /v1/staking/prepare` + `/submit`, `GET /v1/staking/positions`, UI `/stake` |

## Key files

- `sdk/src/gas-note.ts` - note encode/decode; `sdk/src/fees.ts` - `computePaygFee`
- `relayer/src/gas-credits.ts`, `relayer/src/gas.ts`, `relayer/src/gas-payg.ts`, `relayer/src/staking.ts`
- `frontend/lib/gas.ts`, `frontend/lib/gas-credits.ts`, `frontend/lib/gas-payg.ts`, `frontend/lib/staking.ts`
- Spec: `docs/specs/pay-as-you-go-gas.md` · Rules: `.cursor/rules/ghost-product.mdc`
