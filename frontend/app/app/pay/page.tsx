"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { PublicKey } from "@solana/web3.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AppWorkspace,
  RailBlock,
  StatusPill,
  WorkspacePanel,
  formatUsdcRaw,
} from "@/components/app-workspace";
import { useGhostWallet } from "@/hooks/useGhostWallet";
import { fetchGasConfig, toRawAmount, type GasConfig } from "@/lib/gas";
import { quotePayg, paygTransfer, type PaygQuote } from "@/lib/gas-payg";
import { recordActivity } from "@/lib/activity";
import { fetchWalletTokens, type WalletToken } from "@/lib/token-balances";
import { shortAddr } from "@/lib/ghost";
import { getUsdcMint } from "@/lib/config";
import { TokenIcon } from "@/components/token-icon";
import { knownTokenMeta } from "@/lib/token-meta";

export default function PayUsdcPage() {
  const { publicKey, signTransaction, connected } = useGhostWallet();
  const [tokens, setTokens] = useState<WalletToken[]>([]);
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [gas, setGas] = useState<GasConfig | null>(null);
  const [paygQuote, setPaygQuote] = useState<PaygQuote | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<{
    signature: string;
    explorer: string;
    feeRaw?: string;
  } | null>(null);

  const paygEnabled = Boolean(gas?.payg?.enabled);
  const usdcMintStr = useMemo(() => {
    try {
      return gas?.usdcMint || getUsdcMint().toBase58();
    } catch {
      return gas?.usdcMint ?? "";
    }
  }, [gas?.usdcMint]);

  const usdcToken = useMemo(
    () => tokens.find((t) => t.mint === usdcMintStr) ?? null,
    [tokens, usdcMintStr],
  );

  const protocolFeeBps = gas?.payg?.protocolFeeBps ?? 150;

  useEffect(() => {
    fetchGasConfig()
      .then(setGas)
      .catch(() => setGas(null));
  }, []);

  useEffect(() => {
    if (!publicKey) {
      setTokens([]);
      return;
    }
    let cancelled = false;
    fetchWalletTokens(publicKey)
      .then((list) => {
        if (!cancelled) setTokens(list);
      })
      .catch(() => {
        if (!cancelled) setTokens([]);
      });
    return () => {
      cancelled = true;
    };
  }, [publicKey]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!paygEnabled || !publicKey || !to.trim() || !amount) {
      setPaygQuote(null);
      setQuoteErr(null);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(async () => {
      try {
        setQuoteBusy(true);
        setQuoteErr(null);
        new PublicKey(to.trim());
        const amountRaw = toRawAmount(amount, 6);
        if (amountRaw === "0") {
          setPaygQuote(null);
          return;
        }
        const q = await quotePayg({
          from: publicKey.toBase58(),
          to: to.trim(),
          amountRaw,
        });
        if (!cancelled) setPaygQuote(q);
      } catch (e: unknown) {
        if (!cancelled) {
          setPaygQuote(null);
          setQuoteErr(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!cancelled) setQuoteBusy(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [paygEnabled, publicKey, to, amount]);

  const quoteSecondsLeft = useMemo(() => {
    if (!paygQuote) return 0;
    return Math.max(
      0,
      Math.ceil((Date.parse(paygQuote.expiresAt) - now) / 1000),
    );
  }, [paygQuote, now]);

  function setMax() {
    if (!usdcToken) return;
    if (paygQuote) {
      try {
        const bal = BigInt(usdcToken.amountRaw);
        const fee = BigInt(paygQuote.fee.totalRaw);
        if (bal <= fee) {
          setAmount("0");
          return;
        }
        const raw = (bal - fee).toString();
        const whole = raw.slice(0, -6) || "0";
        const frac = raw.slice(-6).padStart(6, "0").replace(/0+$/, "");
        setAmount(frac ? `${whole}.${frac}` : whole);
        return;
      } catch {
        /* fall through */
      }
    }
    setAmount(usdcToken.uiAmount);
  }

  async function onPay() {
    if (!connected || !publicKey || !signTransaction) {
      toast.error("Connect a wallet first.");
      return;
    }
    if (!paygEnabled) {
      toast.error("Pay USDC is not enabled on this relayer.");
      return;
    }
    const recipient = to.trim();
    if (!recipient) {
      toast.error("Enter a recipient address.");
      return;
    }
    try {
      new PublicKey(recipient);
    } catch {
      toast.error("Recipient address looks invalid.");
      return;
    }

    setBusy(true);
    setResult(null);
    try {
      const amountRaw = toRawAmount(amount, 6);
      if (amountRaw === "0") throw new Error("Enter an amount greater than zero");

      let quote = paygQuote;
      if (!quote || quoteSecondsLeft <= 0) {
        quote = await quotePayg({
          from: publicKey.toBase58(),
          to: recipient,
          amountRaw,
        });
        setPaygQuote(quote);
      }

      const totalDebit = BigInt(amountRaw) + BigInt(quote.fee.totalRaw);
      if (usdcToken && totalDebit > BigInt(usdcToken.amountRaw)) {
        throw new Error("Amount + fees exceed your USDC balance");
      }

      const out = await paygTransfer({
        from: publicKey.toBase58(),
        to: recipient,
        amountRaw,
        signTransaction,
      });

      recordActivity({
        kind: "send",
        signature: out.signature,
        explorer: out.explorer,
        at: new Date().toISOString(),
        detail: `pay-usdc ${amount} → ${shortAddr(recipient, 4)}`,
      });
      setResult(out);
      setAmount("");
      setPaygQuote(null);
      toast.success("Sent");

      if (publicKey) {
        fetchWalletTokens(publicKey).then(setTokens).catch(() => undefined);
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const ready = Boolean(paygEnabled && paygQuote && quoteSecondsLeft > 0);
  const totalDebitRaw =
    paygQuote != null
      ? (BigInt(paygQuote.amount) + BigInt(paygQuote.fee.totalRaw)).toString()
      : null;

  return (
    <AppWorkspace
      title="Pay USDC"
      description="Send USDC with zero SOL. Ghost pays the network fee; you pay amount + gas (in USDC) + a 1–2% platform fee in the same transaction. No gas note."
      actions={
        <>
          <StatusPill tone={!paygEnabled ? "warn" : ready ? "ok" : "warn"}>
            {!paygEnabled
              ? "Feature off"
              : paygQuote
                ? `Quote ${quoteSecondsLeft}s`
                : "Quote needed"}
          </StatusPill>
          {!connected ? (
            <StatusPill tone="warn">Wallet disconnected</StatusPill>
          ) : null}
        </>
      }
      rail={
        <>
          <RailBlock title="What you pay">
            <p className="text-[13px] leading-relaxed text-ink/70">
              Recipient gets the full amount you enter. Ghost takes network gas
              (priced in USDC) plus ~{protocolFeeBps / 100}% platform fee from
              your balance in the same tx.
            </p>
            {paygQuote ? (
              <dl className="mt-3 space-y-1.5 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/55">Send</dt>
                  <dd className="font-medium text-ink">
                    {formatUsdcRaw(paygQuote.amount)} USDC
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/55">Network gas</dt>
                  <dd className="text-ink">
                    {formatUsdcRaw(paygQuote.fee.gasRaw)} USDC
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink/55">
                    Platform ({protocolFeeBps / 100}%)
                  </dt>
                  <dd className="text-ink">
                    {formatUsdcRaw(paygQuote.fee.protocolRaw)} USDC
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-ink/10 pt-1.5">
                  <dt className="text-ink/55">You pay</dt>
                  <dd className="font-medium text-ink">
                    {formatUsdcRaw(totalDebitRaw!)} USDC
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-[12px] text-ink/50">
                {quoteBusy
                  ? "Quoting…"
                  : quoteErr || "Enter recipient and amount for a live quote."}
              </p>
            )}
            {paygQuote?.fee.needsAta ? (
              <p className="mt-3 text-[12px] text-ink/70">
                First send to this address costs more (creates their USDC
                account).
              </p>
            ) : null}
          </RailBlock>

          <RailBlock title="Separate from Credits">
            <p className="text-[13px] leading-relaxed text-ink/70">
              This is not prepaid Ghost Gas. No note, no top-up. For note-based
              sends of any token, use{" "}
              <Link href="/app/send" className="underline underline-offset-2">
                Send
              </Link>
              .
            </p>
          </RailBlock>

          {result ? (
            <RailBlock title="Last payment">
              <a
                href={result.explorer}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-ink underline underline-offset-2"
                data-testid="pay-usdc-result"
              >
                View on explorer
                <ExternalLink className="size-3.5" />
              </a>
              <p className="mt-2 font-mono text-[11px] break-all text-ink/45">
                {result.signature}
              </p>
              {result.feeRaw ? (
                <p className="mt-2">
                  Fees paid {formatUsdcRaw(result.feeRaw)} USDC
                </p>
              ) : null}
            </RailBlock>
          ) : null}
        </>
      }
    >
      <WorkspacePanel>
        {!paygEnabled ? (
          <p className="text-[15px] text-ink/70">
            Pay USDC is disabled on this relayer (`PAYG_ENABLED=0`). Prepaid{" "}
            <Link href="/app/send" className="underline underline-offset-2">
              Send
            </Link>{" "}
            still works with a gas note.
          </p>
        ) : (
          <div className="space-y-6">
            <div>
              <Label htmlFor="pay-to">Recipient</Label>
              <Input
                id="pay-to"
                className="mt-2 h-12 rounded-none border-ink/15 bg-cream font-mono text-sm"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Solana address"
                autoComplete="off"
                data-testid="pay-to"
              />
            </div>

            <div>
              <Label htmlFor="pay-amount">Amount (USDC)</Label>
              <div className="relative mt-2">
                <Input
                  id="pay-amount"
                  className="h-12 rounded-none border-ink/15 bg-cream pr-20 text-[22px] tracking-[-0.02em]"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="10.00"
                  inputMode="decimal"
                  data-testid="pay-amount"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 text-[13px] text-ink/45">
                  <TokenIcon
                    symbol="USDC"
                    icon={
                      usdcToken?.icon ||
                      knownTokenMeta(usdcMintStr || "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")
                        ?.icon
                    }
                    size={18}
                  />
                  USDC
                </span>
              </div>
              {usdcToken ? (
                <p className="mt-2 flex items-center gap-2 text-[12px] text-ink/50">
                  <TokenIcon
                    symbol="USDC"
                    icon={usdcToken.icon}
                    size={16}
                  />
                  Available {usdcToken.uiAmount} USDC
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={setMax}
                  >
                    Max
                  </button>
                </p>
              ) : connected ? (
                <p className="mt-2 text-[12px] text-ink/50">No USDC in this wallet.</p>
              ) : null}
              {paygQuote && totalDebitRaw ? (
                <p className="mt-2 text-[13px] text-ink/60">
                  Recipient gets {formatUsdcRaw(paygQuote.amount)} · you are
                  charged {formatUsdcRaw(totalDebitRaw)} USDC
                </p>
              ) : null}
            </div>

            <Button
              size="pill"
              className="h-12 w-full text-[17px] sm:w-auto sm:min-w-[200px]"
              disabled={busy || !connected || !paygEnabled}
              onClick={onPay}
              data-testid="pay-usdc-submit"
            >
              {busy ? "Sending…" : "Pay USDC"}
            </Button>
          </div>
        )}
      </WorkspacePanel>

      {!connected ? (
        <p className="text-[14px] font-normal text-ink/50">
          Connect a wallet from the sidebar to load USDC and sign.
        </p>
      ) : null}
    </AppWorkspace>
  );
}
