"use client";

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="en" className="dark">
            <body style={{ background: "#1a1a2e", color: "#e8e0d4", fontFamily: "system-ui, sans-serif", margin: 0 }}>
                <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
                    <div style={{ maxWidth: "28rem", width: "100%", textAlign: "center" }}>
                        <h1 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "0.5rem" }}>Something went wrong</h1>
                        <p style={{ fontSize: "0.75rem", color: "#9a9080", marginBottom: "1rem" }}>
                            {error.message || "An unexpected error occurred."}
                        </p>
                        {error.digest && (
                            <p style={{ fontSize: "0.625rem", color: "#6b6358", marginBottom: "1rem" }}>
                                Digest: {error.digest}
                            </p>
                        )}
                        <button
                            onClick={reset}
                            style={{
                                padding: "0.5rem 1.5rem",
                                borderRadius: "0.75rem",
                                border: "1px solid rgba(255,255,255,0.08)",
                                background: "rgba(124,182,138,0.15)",
                                color: "#7cb68a",
                                fontSize: "0.875rem",
                                fontWeight: 500,
                                cursor: "pointer",
                            }}
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
