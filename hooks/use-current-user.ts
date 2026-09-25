"use client";

import { useSyncExternalStore } from "react";

/**
 * useCurrentUser — single source of truth for the logged-in user.
 *
 * The simulated/mock session was removed: this stays `null` until the real
 * auth layer lands (NextAuth BFF per structure.md —
 * /api/auth/[...nextauth] + lib/auth/session.ts). While it is null the
 * navbar renders neither the avatar trigger nor the account card.
 *
 * The session is modeled as a tiny external store read with
 * useSyncExternalStore (hydration-safe: null on the server). The auth layer
 * publishes the resolved session through `setSessionUser`.
 */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  /** Absolute URL to the profile picture (host must be allow-listed in next.config). */
  avatarUrl: string;
};

let sessionUser: CurrentUser | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Publish a session resolution (user, or null when signed out). Called by
 * the auth layer once the session is known — e.g. after `useSession()`
 * resolves or a /api/me fetch completes.
 */
export function setSessionUser(user: CurrentUser | null) {
  sessionUser = user;
  listeners.forEach((notify) => notify());
}

const getSnapshot = () => sessionUser;
// No session on the server — keeps SSR markup and first client render equal.
const getServerSnapshot = () => null;

export function useCurrentUser() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // No async resolution happens until auth lands, so nothing is ever loading.
  return { user, isLoading: false };
}
