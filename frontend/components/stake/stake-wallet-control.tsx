"use client";

import { useState } from "react";
import { useGhostWallet } from "@/hooks/useGhostWallet";
import { shortAddr } from "@/lib/ghost";

export function StakeWalletControl() {
  const { connected, connecting, connect, disconnect, publicKey } =
    useGhostWallet();
  const [busy, setBusy] = useState<"connect" | "change" | "disconnect" | null>(
    null,
  );

  async function onConnect() {
    setBusy("connect");
    try {
      await connect("stake");
    } finally {
      setBusy(null);
    }
  }

  async function onChange() {
    setBusy("change");
    try {
      await disconnect();
      await connect("stake");
    } finally {
      setBusy(null);
    }
  }

  async function onDisconnect() {
    setBusy("disconnect");
    try {
      await disconnect();
    } finally {
      setBusy(null);
    }
  }

  if (!connected || !publicKey) {
    return (
      <div className="flex flex-col gap-4 border border-ink/15 bg-paper px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 md:px-6">
        <div className="min-w-0">
          <p className="tag">Wallet</p>
          <p className="t-16 mt-2 font-normal text-ink/65">
            Connect to lock and see your positions. This does not log you into
            the Ghost app.
          </p>
        </div>
        <button
          type="button"
          disabled={connecting || busy !== null}
          onClick={() => void onConnect()}
          className="w-full shrink-0 bg-ink px-[18px] py-[12px] text-[15px] leading-none tracking-[-0.01em] text-cream disabled:opacity-50 sm:w-auto"
        >
          {busy === "connect" || connecting
            ? "Connecting…"
            : "Connect to stake"}
        </button>
      </div>
    );
  }

  const addr = publicKey.toBase58();

  return (
    <div className="flex flex-col gap-4 border border-ink/15 bg-paper px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 md:px-6">
      <div className="min-w-0">
        <p className="tag">Connected for staking</p>
        <p className="mt-2 font-mono text-[14px] tracking-[-0.01em] text-ink">
          {shortAddr(addr, 6)}
        </p>
        <p className="mt-1 hidden break-all font-mono text-[11px] text-ink/40 sm:block">
          {addr}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          disabled={busy !== null || connecting}
          onClick={() => void onChange()}
          className="border border-ink/20 bg-transparent px-[14px] py-[10px] text-[14px] leading-none tracking-[-0.01em] text-ink disabled:opacity-50"
        >
          {busy === "change" ? "Switching…" : "Change"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void onDisconnect()}
          className="border border-ink/20 bg-transparent px-[14px] py-[10px] text-[14px] leading-none tracking-[-0.01em] text-ink disabled:opacity-50"
        >
          {busy === "disconnect" ? "…" : "Disconnect"}
        </button>
      </div>
    </div>
  );
}
