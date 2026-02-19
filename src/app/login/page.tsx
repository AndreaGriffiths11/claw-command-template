"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function LoginContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  const errorMessages: Record<string, string> = {
    invalid_state: "Authentication error. Please try again.",
    no_code: "GitHub did not return an authorization code.",
    token_failed: "Could not verify with GitHub. Try again.",
    unauthorized: "Access denied. Only authorized users can sign in.",
    server_error: "Something went wrong. Please try again.",
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text mb-1">Claw Command Center</h1>
          <p className="text-xs text-text-dim">Multi-Agent Mission Control</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-accent-rose/[0.1] border border-accent-rose/20 text-center">
            <p className="text-xs text-accent-rose">{errorMessages[error] || "An error occurred."}</p>
          </div>
        )}

        <a
          href="/api/auth/login"
          className="w-full flex items-center justify-center gap-3 py-3 rounded-2xl bg-white/[0.06] text-text text-sm font-medium border border-white/[0.08] hover:bg-white/[0.1] transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
          </svg>
          Sign in with GitHub
        </a>

        <p className="text-center text-[10px] text-text-dim mt-4">
          Only authorized GitHub accounts can access this dashboard.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <p className="text-text-dim text-sm">Loading...</p>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
