"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { toast } from "sonner";
import { QueryClientContext } from "@tanstack/react-query";
import { resetUserSession } from "@/lib/sessionScope";
import * as Freighter from "@stellar/freighter-api";
import { requestAuthChallenge, verifyAuthChallenge, signChallengeWithTimeout } from "@/lib/auth";
import { errorMessage, isRecord } from "@/lib/unknown";
import { getRawStorageItem, setRawStorageItem, removeRawStorageItem } from "@/lib/storage";

export interface AuthContextType {
  jwt: string | null;
  address: string | null;
  isConnecting: boolean;
  isInitializing?: boolean;
  loginWithWallet: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_STORAGE_KEY = "stellarsettle.auth-session";

interface StoredAuthSession {
  jwt: string;
  address: string;
}

function readStoredSession(): StoredAuthSession | null {
  try {
    const raw = getRawStorageItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      removeRawStorageItem(AUTH_STORAGE_KEY);
      return null;
    }
    const session: StoredAuthSession = {
      jwt: typeof parsed.jwt === "string" ? parsed.jwt : "",
      address: typeof parsed.address === "string" ? parsed.address : "",
    };
    if (!session.jwt || !session.address) {
      removeRawStorageItem(AUTH_STORAGE_KEY);
      return null;
    }
    const payload = session.jwt.split(".")[1];
    if (payload) {
      const decoded: unknown = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
      if (isRecord(decoded) && typeof decoded.exp === "number" && decoded.exp * 1000 <= Date.now()) {
        removeRawStorageItem(AUTH_STORAGE_KEY);
        return null;
      }
    }
    return session;
  } catch {
    removeRawStorageItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [jwt, setJwt] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isInitializing, setIsInitializing] = useState(true);
  // Optional so the provider still renders in isolated tests without a client.
  const queryClient = useContext(QueryClientContext);

  useEffect(() => {
    const session = readStoredSession();
    if (session) {
      setJwt(session.jwt);
      setAddress(session.address);
    }
    setIsInitializing(false);
  }, []);

  const loginWithWallet = useCallback(async () => {
    setIsConnecting(true);
    try {
      // Step 1: Check wallet connection / request access
      let userAddr: string | null = null;
      let isConnected = false;
      
      try {
        const connectedRes = await Freighter.isConnected();
        isConnected = Boolean(connectedRes?.isConnected && !connectedRes.error);
      } catch {
        isConnected = false;
      }

      if (!isConnected) {
        try {
          const accessRes = await Freighter.requestAccess();
          if (accessRes.error) {
            throw new Error(
              typeof accessRes.error === "string"
                ? accessRes.error
                : accessRes.error.message || "Connection cancelled",
            );
          }
          userAddr = accessRes.address || null;
        } catch (err: unknown) {
          const msg = errorMessage(err, "").toLowerCase();
          if (
            msg.includes("cancel") ||
            msg.includes("decline") ||
            msg.includes("user rejected") ||
            msg.includes("reject")
          ) {
            throw new Error("Connection cancelled");
          }
          throw err;
        }
      } else {
        const addrRes = await Freighter.getAddress();
        if (addrRes.error) {
          throw new Error(
            typeof addrRes.error === "string"
              ? addrRes.error
              : addrRes.error.message || "Failed to get wallet address",
          );
        }
        userAddr = addrRes.address || null;
      }

      if (!userAddr) {
        throw new Error("Connection cancelled");
      }

      // Step 2: Present Stellar challenge transaction
      const { challengeXdr } = await requestAuthChallenge(userAddr);

      // Step 3: Sign challenge with 60-second timeout
      const signedXdr = await signChallengeWithTimeout(challengeXdr);

      // Step 4: Verify challenge and get JWT
      const { token } = await verifyAuthChallenge(userAddr, signedXdr);

      // #835: a different account is signing in; drop the previous one's data.
      if (queryClient && address && address !== userAddr) {
        resetUserSession(queryClient);
      }

      // Store JWT in auth context memory on valid signature
      setJwt(token);
      setAddress(userAddr);
      setRawStorageItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ jwt: token, address: userAddr } satisfies StoredAuthSession),
      );
    } catch (err: unknown) {
      // Ensure no JWT is stored on any failure case
      setJwt(null);
      setAddress(null);
      removeRawStorageItem(AUTH_STORAGE_KEY);
      
      toast.error(errorMessage(err, "Authentication failed"));
      throw err;
    } finally {
      setIsConnecting(false);
    }
  }, [address, queryClient]);

  const logout = useCallback(() => {
    // #835: clear cached user data before the token goes, so nothing from
    // this account renders after logout or is reused by the next one.
    if (queryClient) resetUserSession(queryClient);
    setJwt(null);
    setAddress(null);
    removeRawStorageItem(AUTH_STORAGE_KEY);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        jwt,
        address,
        isConnecting,
        isInitializing,
        loginWithWallet,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

/**
 * Non-throwing auth reader for surfaces that may render outside an
 * AuthProvider, such as the auction panel embedded in the public invoice view.
 * Returns null when no provider is mounted.
 */
export function useOptionalAuth(): AuthContextType | null {
  return useContext(AuthContext) ?? null;
}
