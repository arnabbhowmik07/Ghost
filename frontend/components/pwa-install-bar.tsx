"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "ghost-pwa-bar-dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  if (typeof window === "undefined") return true;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function PwaInstallBar() {
  const [visible, setVisible] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  useEffect(() => {
    if (isStandalone()) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      /* ignore */
    }

    setVisible(true);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      setDeferred(null);
      if (choice.outcome === "accepted") {
        setVisible(false);
      }
      return;
    }
    if (isIos()) {
      setHint("Tap Share, then Add to Home Screen");
      return;
    }
    setHint("Use your browser menu → Install app");
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-cream/10 bg-night text-cream md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      role="region"
      aria-label="Install Ghost app"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center bg-ink text-cream">
            <svg
              viewBox="0 0 19 20"
              className="h-5 w-auto"
              fill="currentColor"
              aria-hidden
            >
              <path d="M2 9a7.5 7.5 0 0115 0v10.5l-2.5-2.2-2.5 2.2-2.5-2.2-2.5 2.2L4.5 17.3 2 19.5z" />
              <rect
                x="6"
                y="7.5"
                width="2.4"
                height="4"
                rx="1.2"
                fill="#252324"
              />
              <rect
                x="10.6"
                y="7.5"
                width="2.4"
                height="4"
                rx="1.2"
                fill="#252324"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em]">
              Install Ghost
            </p>
            <p className="truncate text-[12px] font-normal leading-tight text-cream/55">
              {hint ?? "Add to home screen"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={install}
          className="shrink-0 bg-sun px-3.5 py-2 text-[14px] font-medium leading-none tracking-[-0.01em] text-ink"
        >
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="grid h-9 w-9 shrink-0 place-items-center text-cream/50 transition-colors hover:text-cream"
        >
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden
          >
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </button>
      </div>
    </div>
  );
}
