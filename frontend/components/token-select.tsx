"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { TokenIcon } from "@/components/token-icon";
import type { WalletToken } from "@/lib/token-balances";
import { cn } from "@/lib/utils";

const CUSTOM = "__custom__";

type Props = {
  tokens: WalletToken[];
  value: string;
  onChange: (mint: string) => void;
  disabled?: boolean;
  allowCustom?: boolean;
  emptyLabel?: string;
  id?: string;
  "data-testid"?: string;
};

export function TokenSelect({
  tokens,
  value,
  onChange,
  disabled,
  allowCustom = false,
  emptyLabel = "No tokens found",
  id,
  "data-testid": testId,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected =
    value === CUSTOM
      ? null
      : tokens.find((t) => t.mint === value) ?? null;

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(mint: string) {
    onChange(mint);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        type="button"
        id={id}
        data-testid={testId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-12 w-full items-center gap-3 border border-ink/15 bg-cream px-3 text-left text-[15px] text-ink outline-none",
          "focus-visible:ring-2 focus-visible:ring-ink/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        {selected ? (
          <>
            <TokenIcon
              symbol={selected.label}
              icon={selected.icon}
              size={28}
            />
            <span className="min-w-0 flex-1 truncate font-medium">
              {selected.label}
            </span>
            <span className="shrink-0 tabular-nums text-[13px] text-ink/50">
              {selected.uiAmount}
            </span>
          </>
        ) : value === CUSTOM && allowCustom ? (
          <span className="flex-1 text-ink/70">Other token (paste mint)…</span>
        ) : (
          <span className="flex-1 text-ink/50">
            {tokens.length === 0 ? emptyLabel : "Choose a token"}
          </span>
        )}
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-ink/40 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto border border-ink/15 bg-paper shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
        >
          {tokens.length === 0 ? (
            <li className="px-3 py-3 text-[13px] text-ink/50">{emptyLabel}</li>
          ) : (
            tokens.map((t) => {
              const active = t.mint === value;
              return (
                <li key={t.mint} role="option" aria-selected={active}>
                  <button
                    type="button"
                    className={cn(
                      "flex w-full items-center gap-3 px-3 py-2.5 text-left text-[15px] hover:bg-sand/60",
                      active && "bg-sand/40",
                    )}
                    onClick={() => pick(t.mint)}
                  >
                    <TokenIcon symbol={t.label} icon={t.icon} size={28} />
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">
                      {t.label}
                    </span>
                    <span className="shrink-0 tabular-nums text-[13px] text-ink/50">
                      {t.uiAmount}
                    </span>
                  </button>
                </li>
              );
            })
          )}
          {allowCustom ? (
            <li role="option" aria-selected={value === CUSTOM}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 border-t border-ink/10 px-3 py-2.5 text-left text-[14px] text-ink/70 hover:bg-sand/60",
                  value === CUSTOM && "bg-sand/40",
                )}
                onClick={() => pick(CUSTOM)}
              >
                <TokenIcon symbol="+" size={28} />
                <span>Other token (paste mint)…</span>
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

export { CUSTOM as TOKEN_SELECT_CUSTOM };
