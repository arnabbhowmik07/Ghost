"use client";

import { SolanaProviders } from "@/app/components/WalletProvider";
import { AppKitRouteGate } from "@/components/appkit-route-gate";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { PostHogProvider } from "@/components/posthog-provider";
import { PwaInstallBar } from "@/components/pwa-install-bar";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PostHogProvider>
      <TooltipProvider delayDuration={200}>
        <SolanaProviders>
          <AppKitRouteGate />
          {children}
          <PwaInstallBar />
          <Toaster position="top-right" />
        </SolanaProviders>
      </TooltipProvider>
    </PostHogProvider>
  );
}
