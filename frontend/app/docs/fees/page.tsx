import type { Metadata } from "next";
import Link from "next/link";
import {
  DocsH1,
  DocsH2,
  DocsLead,
  DocsList,
  DocsP,
  DocsShell,
} from "@/components/docs/docs-shell";
import { AEO } from "@/lib/aeo";

export const metadata: Metadata = {
  title: "Fees",
  description:
    "Ghost Gas fees: debit sized to the actual Solana cost of each send, plus a 1–2% platform fee that covers slippage.",
  alternates: { canonical: "/docs/fees" },
};

export default function FeesDocsPage() {
  return (
    <DocsShell activeHref="/docs/fees">
      <DocsH1>Fees</DocsH1>
      <DocsLead>
        You prepay in USDC. Ghost pays SOL. Each sponsored send debits the note
        for what that transaction actually costs, plus a small platform fee.
      </DocsLead>

      <DocsH2>Per-send debit</DocsH2>
      <DocsP>
        <strong className="font-medium text-ink">{AEO.fee}</strong>. The debit
        comes out of the gas note, not out of the SPL transfer amount. Larger or
        heavier transactions (for example creating a recipient token account)
        cost more because the underlying Solana fee is higher.
      </DocsP>

      <DocsH2>Platform fee (1–2%)</DocsH2>
      <DocsP>
        The 1–2% platform fee sits on top of the converted network cost. It
        covers pricing slippage, quote movement, and operator margin so Ghost
        can keep sponsoring SOL reliably.
      </DocsP>

      <DocsH2>What Ghost pays</DocsH2>
      <DocsP>
        Ghost’s relayer pays Solana compute and signature fees (and ATA rent
        when creating a recipient token account is required and allowed). Your
        note is debited in USDC to cover that outlay plus the platform fee.
      </DocsP>

      <DocsH2>Deposits</DocsH2>
      <DocsList
        items={[
          "USDC deposits credit after any configured platform fee.",
          "Non-USDC allowlisted deposits are priced via a live Jupiter quote; a 1–2% platform fee covers slippage so credited USDC may be slightly below the raw quote.",
          "Deposits are verified strictly: transfer instruction shape, treasury ATA, freshness, and replay protection.",
        ]}
      />

      <DocsH2>Shield (separate product)</DocsH2>
      <DocsP>
        {AEO.shieldFee}. Gas and Shield fees are not the same schedule. See{" "}
        <Link href="/docs/shield" className="underline decoration-ink/25 underline-offset-4">
          Shield docs
        </Link>{" "}
        and{" "}
        <Link
          href="/blog/ghost-labs-fees-explained"
          className="underline decoration-ink/25 underline-offset-4"
        >
          Ghost Labs fees explained
        </Link>
        .
      </DocsP>

      <DocsH2>Limits</DocsH2>
      <DocsP>
        Hosts can set rate limits (for example max sponsored txs per hour), fee
        caps, and mint allowlists. Early pilots should keep limits tight.
      </DocsP>

      <DocsH2>Related</DocsH2>
      <DocsList
        items={[
          <Link key="home" href="/" className="underline decoration-ink/25 underline-offset-4">
            Homepage - product overview
          </Link>,
          <Link
            key="how"
            href="/docs/how-it-works"
            className="underline decoration-ink/25 underline-offset-4"
          >
            How Ghost Gas works
          </Link>,
          <Link
            key="blog-fees"
            href="/blog/ghost-labs-fees-explained"
            className="underline decoration-ink/25 underline-offset-4"
          >
            Blog: fees explained
          </Link>,
          <Link
            key="blog-pay"
            href="/blog/pay-solana-gas-fees-in-usdc"
            className="underline decoration-ink/25 underline-offset-4"
          >
            Blog: paying Solana gas in USDC
          </Link>,
        ]}
      />
    </DocsShell>
  );
}
