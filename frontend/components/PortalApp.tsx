"use client";

import React, { useEffect, useState } from "react";
import { fetchCurrentUser } from "@/lib/api";
import type { AuthUser } from "@/lib/types";
import { SignInView } from "./SignInView";
import { StudentDashboard } from "./StudentDashboard";

const STORAGE_KEY = "portal_session_token_v2";
const LEGACY_STORAGE_KEY = "portal_auth_token";

function readStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  window.sessionStorage.removeItem(LEGACY_STORAGE_KEY);
  return (
    window.localStorage.getItem(STORAGE_KEY) ||
    window.sessionStorage.getItem(STORAGE_KEY)
  );
}

function clearStoredToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  window.sessionStorage.removeItem(LEGACY_STORAGE_KEY);
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);
}

export function PortalApp() {
  const [authState, setAuthState] = useState<
    "checking" | "unauthenticated" | "authenticated"
  >("checking");

  useEffect(() => {
    let cancelled = false;
    const token = readStoredToken();

    if (!token) {
      Promise.resolve().then(() => {
        if (!cancelled) setAuthState("unauthenticated");
      });
      return () => {
        cancelled = true;
      };
    }

    fetchCurrentUser(token)
      .then(() => {
        if (cancelled) return;
        setAuthState("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredToken();
        setAuthState("unauthenticated");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignInSuccess = (
    token: string,
    _loggedInUser: AuthUser,
    keepSignedIn: boolean
  ) => {
    clearStoredToken();
    if (keepSignedIn) {
      window.localStorage.setItem(STORAGE_KEY, token);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, token);
    }
    setAuthState("authenticated");
  };

  const handleSignOut = () => {
    clearStoredToken();
    setAuthState("unauthenticated");
  };

  if (authState === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span
            className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-950"
            aria-hidden="true"
          />
          <span>Loading portal...</span>
        </div>
      </div>
    );
  }

  if (authState === "unauthenticated") {
    return <SignInView onSuccess={handleSignInSuccess} />;
  }

  return <StudentDashboard onSignOut={handleSignOut} />;
}
