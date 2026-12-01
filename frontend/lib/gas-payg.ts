import { Transaction } from "@solana/web3.js";
import { RELAYER_URL } from "./config";

export type PaygConfig = {
  enabled: boolean;
  minFeeRaw: string;
  marginBps: number;
  protocolFeeBps: number;
  maxFeeRaw: string;
  quoteTtlSec: number;
};

export type PaygQuote = {
  quoteId: string;
  transaction: string;
  fee: {
    totalRaw: string;
    gasRaw: string;
    protocolRaw: string;
    costLamports: string;
    needsAta: boolean;
    solUsdcPrice: string;
    priceSource: string;
  };
  amount: string;
  treasury: string;
  expiresAt: string;
};

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
}

export async function quotePayg(params: {
  from: string;
  to: string;
  amountRaw: string;
}): Promise<PaygQuote> {
  const res = await fetch(`${RELAYER_URL}/v1/gas/payg/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      from: params.from,
      to: params.to,
      amount: params.amountRaw,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || "PAYG quote failed");
  }
  return json as PaygQuote;
}

export async function submitPayg(params: {
  quoteId: string;
  transactionBase64: string;
}): Promise<{ signature: string; explorer: string; feeRaw: string }> {
  const res = await fetch(`${RELAYER_URL}/v1/gas/payg/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      quoteId: params.quoteId,
      transaction: params.transactionBase64,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || "PAYG submit failed");
  }
  return json;
}

export async function paygTransfer(params: {
  from: string;
  to: string;
  amountRaw: string;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
}): Promise<{ signature: string; explorer: string; feeRaw: string }> {
  const quote = await quotePayg({
    from: params.from,
    to: params.to,
    amountRaw: params.amountRaw,
  });

  const tx = Transaction.from(b64ToBytes(quote.transaction));
  const signed = await params.signTransaction(tx);
  const transactionBase64 = bytesToB64(
    signed.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    }),
  );

  return submitPayg({
    quoteId: quote.quoteId,
    transactionBase64,
  });
}
