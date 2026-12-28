"use client";

import { useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";

const never = () => () => {};

/**
 * Who's signed in, for components that are also rendered on the server. Use this instead of
 * `authClient.useSession()`, which can return the finished lookup while the page is still
 * hydrating. The server always renders "pending", so that mismatch makes React throw the
 * page's HTML away and rebuild it. This stays pending until hydration is done.
 */
export function useSession() {
  const { data, isPending } = authClient.useSession();
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  return hydrated ? { data, isPending } : { data: null, isPending: true };
}
