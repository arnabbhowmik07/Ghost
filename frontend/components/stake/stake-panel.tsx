"use client";

import { useEffect, useMemo, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGhostWallet } from "@/hooks/useGhostWallet";
import { RPC_URL } from "@/lib/config";
import { fetchMintDecimals, toRawAmount } from "@/lib/gas";
import {
  fetchStakingConfig,
  stakeDeposit,
  type StakingConfig,
} from "@/lib/staking";
import {
  DEFAULT_STAKING_TERM_ID,
  STAKING_TERMS,
  STAKING_TREASURY,
  formatApyLabel,
  formatTokenAmount,
  formatUsd,
  getStakingTerm,
  parseStakeAmount,
  termReward,
  termTicket,
  type StakingTerm,
} from "@/src/config/staking";
import {
  DEXSCREENER_PAIR,
  STAKING_ENABLED,
  TOKEN_MINT,
  TOKEN_SYMBOL,
} from "@/src/config/site";

const PRESETS = [0.25, 0.5, 1] as const;

function formatPreset(p: number): string {
  if (p >= 1) return "Max";
  return `${Math.round(p * 100)}%`;
}

export function StakePanel({
  onDeposited,
}: {
  onDeposited?: () => void;
}) {
  const live = STAKING_ENABLED;
  const { connected, connecting, connect, publicKey, signTransaction } =
    useGhostWallet();
  const [termId, setTermId] = useState(DEFAULT_STAKING_TERM_ID);
  const [amount, setAmount] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [busyBalance, setBusyBalance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    signature: string;
    explorer: string;
  } | null>(null);
  const [remote, setRemote] = useState<StakingConfig | null>(null);

  const term = getStakingTerm(termId);
  const principal = parseStakeAmount(amount);
  const reward = termReward(principal, term.apyPercent);
  const ticket = termTicket(principal, term.apyPercent);
  const ticketUsd = priceUsd != null ? ticket * priceUsd : 0;

  const treasury =
    STAKING_TREASURY || remote?.treasury || "";
  const deskOpen = live && Boolean(treasury) && (remote?.enabled ?? true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cfg = await fetchStakingConfig();
        if (!cancelled) setRemote(cfg);
      } catch {
        /* desk can still preview offline */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `https://api.dexscreener.com/latest/dex/pairs/solana/${DEXSCREENER_PAIR}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          pair?: { priceUsd?: string };
          pairs?: { priceUsd?: string }[];
        };
        const raw = data.pair?.priceUsd ?? data.pairs?.[0]?.priceUsd;
        const n = raw ? Number(raw) : NaN;
        if (!cancelled && Number.isFinite(n)) setPriceUsd(n);
      } catch {
        /* price is optional for the preview */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!connected || !publicKey || !live) {
      setBalance(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setBusyBalance(true);
      try {
        const connection = new Connection(RPC_URL, "confirmed");
        const mint = new PublicKey(TOKEN_MINT);
        const ata = getAssociatedTokenAddressSync(mint, publicKey, false);
        const info = await connection
          .getTokenAccountBalance(ata)
          .catch(() => null);
        if (cancelled) return;
        const ui = info?.value?.uiAmount;
        setBalance(typeof ui === "number" && Number.isFinite(ui) ? ui : 0);
      } catch {
        if (!cancelled) setBalance(0);
      } finally {
        if (!cancelled) setBusyBalance(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connected, publicKey, live, receipt?.signature]);

  const previewRows = useMemo(() => {
    return STAKING_TERMS.map((t) => ({
      term: t,
      reward: termReward(principal, t.apyPercent),
      ticket: termTicket(principal, t.apyPercent),
      usd: priceUsd != null ? termTicket(principal, t.apyPercent) * priceUsd : 0,
    }));
  }, [principal, priceUsd]);

  function applyPreset(fraction: number) {
    if (balance == null || balance <= 0) {
      setAmount("0");
      return;
    }
    const next = balance * fraction;
    setAmount(next > 0 ? String(Number(next.toFixed(6))) : "0");
  }

  const canDeposit =
    deskOpen &&
    connected &&
    Boolean(publicKey) &&
    Boolean(treasury) &&
    principal > 0 &&
    (balance == null || principal <= balance) &&
    !busy;

  let ctaLabel = "Staking soon";
  if (live) {
    if (!connected) ctaLabel = connecting ? "Connecting…" : "Connect to stake";
    else if (!treasury) ctaLabel = "Treasury wiring next";
    else if (remote && !remote.enabled) ctaLabel = "Staking offline";
    else if (principal <= 0) ctaLabel = "Enter amount";
    else if (balance != null && principal > balance)
      ctaLabel = "Insufficient balance";
    else if (busy) ctaLabel = "Locking…";
    else ctaLabel = `Lock for ${term.days} days`;
  }

  async function onCta() {
    setError(null);
    if (!live) return;
    if (!connected) {
      await connect("stake");
      return;
    }
    if (!canDeposit || !publicKey) return;
    setBusy(true);
    setReceipt(null);
    try {
      const decimals = await fetchMintDecimals(TOKEN_MINT);
      const amountRaw = toRawAmount(String(principal), decimals);
      const result = await stakeDeposit({
        from: publicKey.toBase58(),
        amountRaw,
        termId: term.id,
        signTransaction,
      });
      setReceipt({ signature: result.signature, explorer: result.explorer });
      setAmount("");
      onDeposited?.();
      try {
        const cfg = await fetchStakingConfig();
        setRemote(cfg);
      } catch {
        /* ignore */
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0 border border-ink/15 bg-paper p-4 sm:p-5 md:p-7">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="tag">Lock desk</p>
          <h2 className="t-28 mt-3">Pick a term</h2>
        </div>
        <span className="shrink-0 border border-ink/15 bg-sun px-2.5 py-1.5 text-[11px] tracking-[-0.01em] text-ink sm:px-3 sm:text-[12px]">
          {deskOpen ? "Gasless" : "Soon"}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-7">
        {STAKING_TERMS.map((t) => (
          <TermCard
            key={t.id}
            term={t}
            selected={termId === t.id}
            samplePrincipal={principal > 0 ? principal : 100_000}
            disabled={!live || busy}
            onSelect={() => setTermId(t.id)}
          />
        ))}
      </div>

      <div className="mt-6 space-y-2 sm:mt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="stake-amount" className="t-14 text-ink/60">
            Amount
          </label>
          <div className="flex items-center gap-3">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={!live || !connected || balance == null || busy}
                onClick={() => applyPreset(p)}
                className="t-14 text-ink/55 underline-offset-2 hover:text-ink hover:underline disabled:pointer-events-none disabled:opacity-40"
              >
                {formatPreset(p)}
              </button>
            ))}
          </div>
        </div>
        <div className="relative">
          <Input
            id="stake-amount"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            disabled={!live || busy}
            onChange={(e) => setAmount(e.target.value)}
            className="h-12 border-ink/15 bg-cream pr-[5.5rem] text-[17px] sm:pr-28"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 max-w-[5rem] -translate-y-1/2 truncate text-[11px] tracking-[0.04em] text-ink/45 sm:max-w-none sm:text-[13px]">
            ${TOKEN_SYMBOL}
          </span>
        </div>
        <p className="t-14 break-words font-normal text-ink/45">
          Wallet{" "}
          {connected
            ? busyBalance
              ? "…"
              : `${formatTokenAmount(balance ?? 0)} $${TOKEN_SYMBOL}`
            : "-"}
        </p>
      </div>

      {/* Mobile: stacked preview cards. Desktop: table. */}
      <div className="mt-6 space-y-2 md:hidden">
        {previewRows.map((row) => {
          const active = row.term.id === termId;
          return (
            <button
              key={row.term.id}
              type="button"
              disabled={!live || busy}
              onClick={() => setTermId(row.term.id)}
              className={`flex w-full items-start justify-between gap-3 border px-3 py-3 text-left disabled:opacity-50 ${
                active
                  ? "border-ink bg-sun/40 text-ink"
                  : "border-ink/10 bg-cream text-ink/70"
              }`}
            >
              <div className="min-w-0">
                <p className="text-[14px] tracking-[-0.01em]">
                  {row.term.days}d · {row.term.apyPercent}%
                </p>
                <p className="mt-1 text-[12px] text-ink/45">
                  +{formatTokenAmount(row.reward)} reward
                </p>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="text-[14px]">{formatTokenAmount(row.ticket)}</p>
                <p className="mt-1 text-[12px] text-ink/40">
                  {formatUsd(row.usd)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 hidden overflow-x-auto border border-ink/10 md:block">
        <table className="w-full min-w-[420px] text-left text-[13px]">
          <thead className="border-b border-ink/10 bg-cream/60 text-ink/50">
            <tr>
              <th className="px-3 py-2 font-normal">Term</th>
              <th className="px-3 py-2 font-normal">APY</th>
              <th className="px-3 py-2 font-normal">Reward</th>
              <th className="px-3 py-2 font-normal">You receive</th>
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row) => {
              const active = row.term.id === termId;
              return (
                <tr
                  key={row.term.id}
                  className={
                    active
                      ? "bg-sun/40 text-ink"
                      : "text-ink/70 hover:bg-cream/80"
                  }
                >
                  <td className="px-3 py-2.5 tabular-nums">
                    <button
                      type="button"
                      disabled={!live || busy}
                      onClick={() => setTermId(row.term.id)}
                      className="text-left disabled:pointer-events-none"
                    >
                      {row.term.days} days
                    </button>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {row.term.apyPercent}%
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    +{formatTokenAmount(row.reward)}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {formatTokenAmount(row.ticket)}
                    <span className="ml-2 text-ink/40">
                      {formatUsd(row.usd)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 border border-ink/10 bg-cream p-3 sm:grid-cols-4 sm:p-4">
        <Stat label="Term" value={`${term.days}d`} />
        <Stat label="APY" value={`${term.apyPercent}%`} />
        <Stat label="Reward" value={`+${formatTokenAmount(reward)}`} />
        <Stat
          label="Ticket"
          value={formatTokenAmount(ticket)}
          hint={formatUsd(ticketUsd)}
        />
      </div>

      <Button
        type="button"
        disabled={
          !live ||
          connecting ||
          busy ||
          (connected && !canDeposit)
        }
        onClick={() => void onCta()}
        className="mt-6 h-12 w-full"
        title={
          !treasury && connected
            ? "Staking treasury address not published yet"
            : undefined
        }
      >
        {ctaLabel}
      </Button>

      {error ? (
        <p className="mt-3 t-14 font-normal leading-[1.45] text-red-700">
          {error}
        </p>
      ) : null}
      {receipt ? (
        <p className="mt-3 t-14 font-normal leading-[1.45] text-ink/65">
          Locked.{" "}
          <a
            href={receipt.explorer}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            View transaction
          </a>
        </p>
      ) : null}

      <p className="mt-3 t-14 font-normal leading-[1.45] text-ink/45">
        Ghost pays the SOL fee. ${TOKEN_SYMBOL} goes to the staking treasury and
        is logged as a lock. Rewards are paid manually after unlock - there is
        no auto-claim yet.
      </p>
    </div>
  );
}

function TermCard({
  term,
  selected,
  samplePrincipal,
  disabled,
  onSelect,
}: {
  term: StakingTerm;
  selected: boolean;
  samplePrincipal: number;
  disabled?: boolean;
  onSelect: () => void;
}) {
  const unlock = termTicket(samplePrincipal, term.apyPercent);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={`border px-3 py-3 text-left transition-colors disabled:opacity-50 sm:px-4 ${
        selected
          ? "border-ink bg-ink text-cream"
          : "border-ink/15 bg-cream text-ink hover:border-ink/35"
      }`}
    >
      <p className="text-[12px] tracking-[-0.01em] opacity-70 sm:text-[13px]">
        {term.days} days
      </p>
      <p className="mt-1 text-[15px] tracking-[-0.02em] sm:text-[17px]">
        {formatApyLabel(term.apyPercent)}
      </p>
      <p
        className={`mt-2 text-[11px] tabular-nums sm:text-[12px] ${
          selected ? "text-cream/70" : "text-ink/45"
        }`}
      >
        <span className="sm:hidden">{formatTokenAmount(unlock)}</span>
        <span className="hidden sm:inline">
          {formatTokenAmount(unlock)} at unlock
        </span>
      </p>
    </button>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="t-14 text-ink/50">{label}</p>
      <p className="mt-1 truncate text-[15px] tracking-[-0.02em] tabular-nums sm:text-[16px]">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 truncate text-[12px] text-ink/40 tabular-nums">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
