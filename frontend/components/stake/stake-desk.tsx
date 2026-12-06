"use client";

import { useState } from "react";
import { StakePanel } from "@/components/stake/stake-panel";
import { StakePositions } from "@/components/stake/stake-positions";

export function StakeDesk() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <section className="gutter grid gap-6 py-10 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:gap-10 md:py-20">
      <div className="order-2 min-w-0 md:order-1">
        <p className="tag">Position</p>
        <h2 className="t-48 mt-5 max-w-[14ch]">Lock desk</h2>
        <p className="t-16 mt-4 max-w-[42ch] font-normal leading-[1.5] text-ink/65 md:mt-5">
          Pick a term, enter an amount, and preview the ticket you receive at
          unlock. Longer locks pay a higher yield. Ghost sponsors the SOL fee;
          rewards are distributed manually after unlock.
        </p>
        <div className="mt-6 md:mt-10">
          <StakePositions refreshKey={refreshKey} />
        </div>
      </div>
      <div className="order-1 min-w-0 md:order-2">
        <StakePanel onDeposited={() => setRefreshKey((k) => k + 1)} />
      </div>
    </section>
  );
}
