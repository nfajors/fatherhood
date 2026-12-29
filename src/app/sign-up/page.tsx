import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { googleSignInEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Create your account" };
// Reads the Google keys when the page is opened, not when the site is built.
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold">Create your account</h1>
      <div className="mt-8">
        <Suspense>
          <AuthForm mode="sign-up" google={googleSignInEnabled()} />
        </Suspense>
      </div>
    </div>
  );
}
