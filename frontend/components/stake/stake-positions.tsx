"use client";

import { useCallback, useEffect, useState } from "react";
import { useGhostWallet } from "@/hooks/useGhostWallet";
import {
  fetchStakePositions,
  fetchStakingConfig,
  type StakeDeposit,
} from "@/lib/staking";
import { STAKING_TREASURY } from "@/src/config/staking";
import { TOKEN_SYMBOL } from "@/src/config/site";

export function StakePositions({
  refreshKey = 0,
}: {
  refreshKey?: number;
}) {
  const { connected, publicKey } = useGhostWallet();
  const [positions, setPositions] = useState<StakeDeposit[]>([]);
  const [depositCount, setDepositCount] = useState(0);
  const [treasury, setTreasury] = useState(STAKING_TREASURY);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setBusy(true);
    try {
      const cfg = await fetchStakingConfig();
      setDepositCount(cfg.depositCount);
      if (cfg.treasury) setTreasury(cfg.treasury);
      if (publicKey) {
        const { positions: next } = await fetchStakePositions(
          publicKey.toBase58(),
        );
        setPositions(next);
      } else {
        setPositions([]);
      }
    } catch {
      /* keep last */
    } finally {
      setBusy(false);
    }
  }, [publicKey]);

  useEffect(() => {
    void reload();
  }, [reload, refreshKey]);

  return (
    <div className="min-w-0 border border-ink/15 bg-paper p-4 sm:p-5 md:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="tag">Locked ${TOKEN_SYMBOL}</p>
          <h3 className="t-28 mt-3">Active positions</h3>
        </div>
        <p className="t-14 tabular-nums text-ink/50">
          Treasury deposits {depositCount}
          {busy ? " · …" : ""}
        </p>
      </div>

      {!connected ? (
        <p className="mt-4 t-14 font-normal leading-[1.5] text-ink/55">
          Connect a wallet to see your locks. Transfers to the treasury are
          recorded here after a successful gasless submit.
        </p>
      ) : positions.length === 0 ? (
        <p className="mt-4 t-14 font-normal leading-[1.5] text-ink/55">
          No locks yet for this wallet. Pick a term and lock ${TOKEN_SYMBOL} on
          the desk.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {positions
            .slice()
            .reverse()
            .map((p) => (
              <li
                key={p.signature}
                className="min-w-0 border border-ink/10 bg-cream px-3 py-3 sm:px-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="min-w-0 break-words text-[15px] tracking-[-0.02em] tabular-nums sm:text-[16px]">
                    {p.amountUi} ${TOKEN_SYMBOL}
                  </p>
                  <p className="t-14 shrink-0 text-ink/50">
                    {p.termDays}d · {p.apyPercent}%
                  </p>
                </div>
                <p className="mt-1 t-14 font-normal text-ink/45">
                  Unlock{" "}
                  {new Date(p.unlockAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
                <a
                  href={`https://solscan.io/tx/${p.signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block max-w-full truncate font-mono text-[11px] text-ink/40 underline-offset-2 hover:text-ink hover:underline sm:max-w-none sm:break-all sm:whitespace-normal"
                >
                  {p.signature}
                </a>
              </li>
            ))}
        </ul>
      )}

      {treasury ? (
        <p className="mt-5 break-all font-mono text-[12px] text-ink/45">
          Treasury {treasury}
        </p>
      ) : (
        <p className="mt-5 t-14 font-normal text-ink/45">
          Treasury address publishes with staking env.
        </p>
      )}
    </div>
  );
}
