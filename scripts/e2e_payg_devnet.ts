/**
 * Devnet e2e for PAYG. Requires:
 *   PAYG_ENABLED=1 on the relayer
 *   RELAYER_URL, RPC_URL, a funded USDC wallet keypair
 *
 * This script is a scaffold — fill KEYPAIR_PATH and run against a live relayer:
 *   npx tsx scripts/e2e_payg_devnet.ts
 *
 * Cases covered when wired:
 *   - existing recipient ATA
 *   - new recipient ATA
 *   - Send max (balance - fee)
 *   - tampered tx rejected
 *   - expired quote → 410
 */
import { readFileSync } from "node:fs";

async function main() {
  const relayer = process.env.RELAYER_URL || "http://127.0.0.1:3001";
  const cfgRes = await fetch(`${relayer}/v1/gas/config`);
  const cfg = await cfgRes.json();
  console.log("gas.config.payg =", cfg.payg);

  if (!cfg.payg?.enabled) {
    console.error("PAYG_ENABLED is off on the relayer. Set PAYG_ENABLED=1 and retry.");
    process.exit(1);
  }

  const keyPath = process.env.PAYG_E2E_KEYPAIR;
  if (!keyPath) {
    console.log(
      "Scaffold OK. Set PAYG_E2E_KEYPAIR to a JSON keypair path to run full transfers.",
    );
    console.log("Skipping live send (no keypair).");
    return;
  }

  // Placeholder for full flow once a keypair is provided.
  const raw = readFileSync(keyPath, "utf8");
  JSON.parse(raw);
  console.log("Keypair loaded. Wire quote→sign→submit here for live signatures.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
