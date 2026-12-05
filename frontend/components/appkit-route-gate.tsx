"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppKit, useAppKitState } from "@reown/appkit/react";
import "@/lib/appkit";

/**
 * AppKit is mounted app-wide for session state. Connect modal is allowed on
 * /login (app session) and /stake (stake-only signing; does not log into /app).
 * Elsewhere, auto-close so mobile reconnect does not open it on landing/docs/app.
 */
export function AppKitRouteGate() {
  const pathname = usePathname();
  const { close } = useAppKit();
  const { open } = useAppKitState();

  useEffect(() => {
    const allowed =
      pathname === "/login" ||
      pathname === "/stake" ||
      pathname.startsWith("/stake/");
    if (allowed) return;
    if (!open) return;
    void close();
  }, [pathname, open, close]);

  return null;
}
