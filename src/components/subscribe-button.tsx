"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { PlanId } from "@/lib/config";

/**
 * Starts Stripe Checkout; sends signed-out visitors to sign up first. They come
 * back to /pricing?plan=..., where `autoStart` carries on to checkout without a
 * second click.
 */
export function SubscribeButton({ plan, children, autoStart = false, ...props }: { plan: PlanId; autoStart?: boolean } & ButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(auto = false) {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) {
        if (auto) {
          setPending(false);
          return;
        }
        router.push(`/sign-up?next=${encodeURIComponent(`/pricing?plan=${plan}`)}`);
        return;
      }
      const data = (await res.json()) as { url?: string };
      if (!res.ok || !data.url) throw new Error();
      // Drop ?plan= first, so coming Back from checkout doesn't start it again.
      if (auto) window.history.replaceState(null, "", window.location.pathname);
      window.location.assign(data.url);
    } catch {
      setError("Checkout could not start. Please try again.");
      setPending(false);
    }
  }

  const started = useRef(false);
  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    void start(true);
    // Once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <Button onClick={() => start()} disabled={pending} {...props}>
        {pending ? "Starting checkout..." : children}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
