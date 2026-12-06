"use client";

import { useEffect, useRef, useState } from "react";
import { TOKEN_SYMBOL } from "@/src/config/site";

type Props = {
  src: string;
  openUrl: string;
};

/**
 * DexScreener embed: responsive ratio by default, grows to viewport height
 * when the chart scrolls into view.
 */
export function StakeChartEmbed({ src, openUrl }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setExpanded(entry.isIntersecting && entry.intersectionRatio >= 0.3);
      },
      { threshold: [0, 0.3, 0.5, 0.7], rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tag">Market</p>
          <h2 className="t-48 mt-5">Chart</h2>
          <p className="mt-3 t-14 font-normal text-ink/55">
            ${TOKEN_SYMBOL}/SOL on DexScreener.
          </p>
        </div>
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="t-14 text-ink/55 underline-offset-2 hover:text-ink hover:underline"
        >
          Open on DexScreener
        </a>
      </div>

      <div
        id="dexscreener-embed"
        className={`relative mt-8 w-full overflow-hidden border border-ink/15 bg-coal transition-[height,min-height] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] ${
          expanded
            ? "h-[100dvh] min-h-[100dvh]"
            : "aspect-[4/5] h-auto min-h-0 min-[1400px]:aspect-[20/13]"
        }`}
      >
        <iframe
          title={`${TOKEN_SYMBOL} DexScreener chart`}
          src={src}
          className="absolute inset-0 h-full w-full border-0"
          allow="clipboard-write"
          loading="lazy"
        />
      </div>
    </div>
  );
}
