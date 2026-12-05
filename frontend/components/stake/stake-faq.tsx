"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { STAKING_TERMS, formatApyLabel } from "@/src/config/staking";
import { TOKEN_SYMBOL } from "@/src/config/site";

const termSummary = STAKING_TERMS.map(
  (t) => `${t.days}d · ${formatApyLabel(t.apyPercent)}`,
).join("; ");

const items = [
  {
    q: `How does staking $${TOKEN_SYMBOL} work?`,
    a: `You pick a lock term, deposit $${TOKEN_SYMBOL} to the staking treasury, and receive principal plus the term yield at unlock. Active positions show on this page once settlement is live.`,
  },
  {
    q: "What are the lock terms?",
    a: `Current desk rates: ${termSummary}. The yield shown is the reward paid for that lock (same model as a fixed-term staking desk), not a day-prorated APY.`,
  },
  {
    q: "When can I unlock?",
    a: "At the end of the selected term. Early-exit rules ship with the staking program and will be reflected on this desk.",
  },
  {
    q: "Where do rewards come from?",
    a: "Term rewards are paid from the staking treasury / program allocation. Separately, Ghost Gas protocol fees fund product operations — gas notes and staking locks are different rails.",
  },
  {
    q: `Does staking affect Ghost Gas credits?`,
    a: `No. Gas notes sponsor Solana fees for sends. Locking $${TOKEN_SYMBOL} is a separate treasury deposit for term yield.`,
  },
  {
    q: "What are the risks?",
    a: "Smart-contract risk, lockup illiquidity, market risk on the token, and parameter changes. Nothing on this page is financial advice. Read the Risk Disclosure before participating.",
  },
];

export function StakeFaq() {
  return (
    <Accordion type="single" collapsible className="w-full border-t border-ink/15">
      {items.map((item, i) => (
        <AccordionItem
          key={item.q}
          value={`item-${i}`}
          className="border-b border-ink/15"
        >
          <AccordionTrigger className="t-20 py-5 text-left hover:no-underline">
            {item.q}
          </AccordionTrigger>
          <AccordionContent className="pb-5 text-[16px] font-normal leading-[1.55] text-ink/65">
            {item.a}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
