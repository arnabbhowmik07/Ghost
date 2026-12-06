"use client";

import { useEffect, useRef, useState } from "react";
import { TOKEN_SYMBOL } from "@/src/config/site";

type Props = {
  src: string;
  openUrl: string;
};

/**
 * DexScreener embed: responsive ratio by default, grows toward viewport height
 * when scrolled into view (capped on small screens so the page stays usable).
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
        setExpanded(entry.isIntersecting && entry.intersectionRatio >= 0.25);
      },
      { threshold: [0, 0.25, 0.45, 0.65], rootMargin: "0px 0px -5% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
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
          className="t-14 shrink-0 text-ink/55 underline-offset-2 hover:text-ink hover:underline"
        >
          Open on DexScreener
        </a>
      </div>

      <div
        id="dexscreener-embed"
        className={`relative mt-6 w-full overflow-hidden border border-ink/15 bg-coal transition-[height,min-height] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] sm:mt-8 ${
          expanded
            ? "h-[min(100dvh,720px)] min-h-[min(100dvh,720px)] sm:h-[min(100dvh,900px)] sm:min-h-[min(100dvh,900px)]"
            : "aspect-[4/5] h-auto min-h-[280px] min-[1400px]:aspect-[20/13]"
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
