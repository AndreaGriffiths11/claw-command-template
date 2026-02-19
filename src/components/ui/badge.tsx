import { cn } from "@/lib/utils";

const variants: Record<string, string> = {
  default: "bg-white/[0.06] text-text-muted border-white/[0.08]",
  green: "bg-accent-green/[0.1] text-accent-green border-accent-green/20",
  amber: "bg-accent-amber/[0.1] text-accent-amber border-accent-amber/20",
  rose: "bg-accent-rose/[0.1] text-accent-rose border-accent-rose/20",
  blue: "bg-accent-blue/[0.1] text-accent-blue border-accent-blue/20",
  lavender: "bg-accent-lavender/[0.1] text-accent-lavender border-accent-lavender/20",
};

export function Badge({
  variant = "default",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof variants }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
