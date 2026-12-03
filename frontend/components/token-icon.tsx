"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  symbol?: string;
  icon?: string | null;
  size?: number;
  className?: string;
};

/** Circular token logo with initials fallback when the image fails or is missing. */
export function TokenIcon({ symbol, icon, size = 24, className }: Props) {
  const [broken, setBroken] = useState(false);
  const initials = (symbol || "?").slice(0, 2).toUpperCase();
  const showImg = Boolean(icon) && !broken;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink/10 text-ink",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={icon!}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <span
          className="font-medium leading-none"
          style={{ fontSize: Math.max(9, Math.round(size * 0.38)) }}
        >
          {initials}
        </span>
      )}
    </span>
  );
}
