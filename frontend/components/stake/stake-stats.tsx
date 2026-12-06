"use client";

import { useEffect, useState } from "react";
import { fetchStakingConfig } from "@/lib/staking";
import { STAKING_TERMS, formatApyLabel } from "@/src/config/staking";
import { TOKEN_SYMBOL } from "@/src/config/site";

export function StakeStats() {
  const [depositCount, setDepositCount] = useState(0);
  const maxApy = Math.max(...STAKING_TERMS.map((t) => t.apyPercent));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cfg = await fetchStakingConfig();
        if (!cancelled) setDepositCount(cfg.depositCount);
      } catch {
        /* keep 0 */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="gutter border-b border-ink/10 py-8 md:py-12">
      <div className="grid grid-cols-1 gap-px bg-ink/10 sm:grid-cols-3">
        <div className="bg-cream px-4 py-5 sm:px-5 sm:py-6 md:px-6">
          <p className="t-14 text-ink/50">Treasury deposits</p>
          <p className="t-28 mt-2 tabular-nums sm:mt-3">{depositCount}</p>
        </div>
        <div className="bg-cream px-4 py-5 sm:px-5 sm:py-6 md:px-6">
          <p className="t-14 text-ink/50">Terms</p>
          <p className="t-28 mt-2 tabular-nums sm:mt-3">{STAKING_TERMS.length}</p>
        </div>
        <div className="bg-cream px-4 py-5 sm:px-5 sm:py-6 md:px-6">
          <p className="t-14 text-ink/50">Top lock yield</p>
          <p className="t-28 mt-2 tabular-nums sm:mt-3">{formatApyLabel(maxApy)}</p>
        </div>
      </div>
      <p className="mt-5 max-w-[52ch] t-14 font-normal leading-[1.5] text-ink/55">
        Connect your wallet and lock ${TOKEN_SYMBOL}. Ghost pays the SOL fee.
        Deposits are logged for manual reward distribution after unlock.
      </p>
    </section>
  );
}
