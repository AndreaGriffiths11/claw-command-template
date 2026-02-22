"use client";

import { useEffect } from "react";

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Page error:", error);
    }, [error]);

    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="max-w-md text-center space-y-4">
                <h2 className="text-lg font-semibold text-text">Something went wrong</h2>
                <p className="text-xs text-text-muted">
                    {error.message || "An unexpected error occurred."}
                </p>
                {error.digest && (
                    <p className="text-[10px] text-text-dim">Digest: {error.digest}</p>
                )}
                <button
                    onClick={reset}
                    className="px-4 py-2 rounded-xl bg-accent-green/[0.15] text-accent-green text-sm font-medium hover:bg-accent-green/[0.25] transition-colors"
                >
                    Try again
                </button>
            </div>
        </div>
    );
}
