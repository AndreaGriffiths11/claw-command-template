import { cn } from "@/lib/utils";

export function StatusDot({
  status,
  className,
}: {
  status: "good" | "warn" | "bad" | "idle";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block w-2 h-2 rounded-full",
        status === "good" && "bg-status-good shadow-[0_0_6px_rgba(124,182,138,0.4)]",
        status === "warn" && "bg-status-warn shadow-[0_0_6px_rgba(212,169,90,0.4)]",
        status === "bad" && "bg-status-bad shadow-[0_0_6px_rgba(201,123,132,0.4)]",
        status === "idle" && "bg-text-dim",
        className
      )}
    />
  );
}
