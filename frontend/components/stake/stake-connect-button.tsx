"use client";

import { useGhostWallet } from "@/hooks/useGhostWallet";

export function StakeConnectButton() {
  const { connected, connecting, connect, publicKey } = useGhostWallet();

  if (connected && publicKey) {
    const short = `${publicKey.toBase58().slice(0, 4)}…${publicKey
      .toBase58()
      .slice(-4)}`;
    return (
      <span className="inline-flex items-center border border-ink/20 bg-transparent px-[18px] py-[13px] text-[17px] leading-none tracking-[-0.01em] text-ink">
        {short}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void connect("stake")}
      disabled={connecting}
      className="inline-flex items-center border border-ink/20 bg-transparent px-[18px] py-[13px] text-[17px] leading-none tracking-[-0.01em] text-ink disabled:opacity-50"
    >
      {connecting ? "Connecting…" : "Connect to stake"}
    </button>
  );
}
