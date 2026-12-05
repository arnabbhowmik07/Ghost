"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PublicKey,
  Transaction,
  VersionedTransaction,
} from "@solana/web3.js";
import {
  useAppKit,
  useAppKitAccount,
  useAppKitProvider,
  useAppKitState,
  useDisconnect,
} from "@reown/appkit/react";
import type { Provider } from "@reown/appkit-adapter-solana/react";
import { ENABLE_DEV_WALLET } from "@/lib/config";
import { trackWalletConnected } from "@/lib/analytics";
import {
  clearAppSession,
  hasAppSession,
  setAppSession,
} from "@/lib/app-session";
import { GhostDevWalletAdapter } from "@/lib/devWallet";
import "@/lib/appkit";

type SignerWallet = {
  publicKey: PublicKey | null;
  signTransaction: <T extends Transaction | VersionedTransaction>(
    tx: T,
  ) => Promise<T>;
  signAllTransactions: <T extends Transaction | VersionedTransaction>(
    txs: T[],
  ) => Promise<T[]>;
};

export type ConnectPurpose = "app" | "stake";

let sharedDevAdapter: GhostDevWalletAdapter | null = null;

function getDevAdapter(): GhostDevWalletAdapter {
  if (!sharedDevAdapter) sharedDevAdapter = new GhostDevWalletAdapter();
  return sharedDevAdapter;
}

/**
 * Wallet bridge: Reown AppKit (any Solana wallet + WalletConnect QR)
 * plus optional Ghost Dev Wallet for CI / local demos.
 *
 * Connect purpose:
 * - `app`  → login into /app (sets app session)
 * - `stake` → sign stake locks only (no app session)
 */
export function useGhostWallet() {
  const { open } = useAppKit();
  const { disconnect } = useDisconnect();
  const { address, isConnected, status } = useAppKitAccount({
    namespace: "solana",
  });
  const { walletProvider } = useAppKitProvider<Provider>("solana");
  const { loading } = useAppKitState();

  const [devConnected, setDevConnected] = useState(false);
  const [devConnecting, setDevConnecting] = useState(false);
  const [devPublicKey, setDevPublicKey] = useState<PublicKey | null>(null);
  const [appSession, setAppSessionState] = useState(false);

  useEffect(() => {
    setAppSessionState(hasAppSession());
  }, []);

  useEffect(() => {
    if (!ENABLE_DEV_WALLET) return;
    const adapter = getDevAdapter();
    const sync = () => {
      setDevConnected(adapter.connected);
      setDevPublicKey(adapter.publicKey);
    };
    sync();
    adapter.on("connect", sync);
    adapter.on("disconnect", sync);
    return () => {
      adapter.off("connect", sync);
      adapter.off("disconnect", sync);
    };
  }, []);

  const appkitPublicKey = useMemo(() => {
    if (!address) return null;
    try {
      return new PublicKey(address);
    } catch {
      return null;
    }
  }, [address]);

  const usingDev = ENABLE_DEV_WALLET && devConnected && !isConnected;
  const publicKey = usingDev ? devPublicKey : appkitPublicKey;
  const connected = usingDev || Boolean(isConnected && publicKey);
  const connecting =
    loading ||
    status === "connecting" ||
    status === "reconnecting" ||
    devConnecting;

  /** Wallet is connected AND user entered via /login (not stake-only). */
  const appAuthenticated = connected && (usingDev || appSession);

  useEffect(() => {
    if (!connected || !publicKey) return;
    trackWalletConnected(
      publicKey.toBase58(),
      usingDev ? "dev" : "appkit",
    );
  }, [connected, publicKey, usingDev]);

  const connect = useCallback(
    async (purpose: ConnectPurpose = "app") => {
      if (typeof window !== "undefined") {
        const path = window.location.pathname;
        if (purpose === "app") {
          if (!path.startsWith("/login")) {
            window.location.assign("/login");
            return;
          }
        } else if (purpose === "stake") {
          const onStake =
            path === "/stake" || path.startsWith("/stake/");
          if (!onStake) {
            window.location.assign("/stake");
            return;
          }
        }
      }

      // Stake connect must not grant /app access.
      // App session is set by /login after a successful wallet connect.
      await open({ view: "Connect", namespace: "solana" });
    },
    [open],
  );

  const enterAppSession = useCallback(() => {
    setAppSession();
    setAppSessionState(true);
  }, []);

  const connectDevWallet = useCallback(async () => {
    if (!ENABLE_DEV_WALLET) throw new Error("Dev wallet is disabled");
    setDevConnecting(true);
    try {
      const adapter = getDevAdapter();
      if (!adapter.connected) await adapter.connect();
      setDevConnected(true);
      setDevPublicKey(adapter.publicKey);
      setAppSession();
      setAppSessionState(true);
    } finally {
      setDevConnecting(false);
    }
  }, []);

  const disconnectWallet = useCallback(async () => {
    clearAppSession();
    setAppSessionState(false);
    if (usingDev || devConnected) {
      try {
        await getDevAdapter().disconnect();
      } catch {
        /* ignore */
      }
      setDevConnected(false);
      setDevPublicKey(null);
    }
    if (isConnected) {
      await disconnect({ namespace: "solana" });
    }
  }, [usingDev, devConnected, isConnected, disconnect]);

  const signTransaction = useCallback(
    async <T extends Transaction | VersionedTransaction>(tx: T): Promise<T> => {
      if (usingDev) {
        return getDevAdapter().signTransaction(tx);
      }
      if (!walletProvider?.signTransaction) {
        throw new Error("Wallet does not support signTransaction");
      }
      return walletProvider.signTransaction(tx);
    },
    [usingDev, walletProvider],
  );

  const signAllTransactions = useCallback(
    async <T extends Transaction | VersionedTransaction>(
      txs: T[],
    ): Promise<T[]> => {
      if (usingDev) {
        return getDevAdapter().signAllTransactions(txs);
      }
      if (!walletProvider?.signAllTransactions) {
        throw new Error("Wallet does not support signAllTransactions");
      }
      return walletProvider.signAllTransactions(txs);
    },
    [usingDev, walletProvider],
  );

  /** Shape expected by Anchor `AnchorProvider` / `depositUsdc`. */
  const anchorWallet: SignerWallet | null = useMemo(() => {
    if (!publicKey) return null;
    return {
      publicKey,
      signTransaction,
      signAllTransactions,
    };
  }, [publicKey, signTransaction, signAllTransactions]);

  return {
    publicKey,
    connected,
    connecting,
    appAuthenticated,
    connect,
    enterAppSession,
    connectDevWallet,
    disconnect: disconnectWallet,
    signTransaction,
    signAllTransactions,
    anchorWallet,
  };
}
