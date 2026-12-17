import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string | undefined;
  markClassName?: string | undefined;
  label?: string | undefined;
}

/** ClawOps' monochrome three-prong claw on a rounded-square tile. */
export function Logo({ className, markClassName, label }: LogoProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary text-primary-foreground", className)}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("h-3/5 w-3/5", markClassName)}
        >
          <path d="M12 3v4" />
          <circle cx="12" cy="8.5" r="1.5" />
          <path d="M10.8 9.5 7 13l-.7 4.5c-.1 1 .7 1.8 1.6 1.5l1.5-.6" />
          <path d="m13.2 9.5 3.8 3.5.7 4.5c.1 1-.7 1.8-1.6 1.5l-1.5-.6" />
          <path d="M12 10v5.5c0 1.2-.9 2.2-2 2.4" />
        </svg>
      </div>
      {label && <span className="text-lg font-semibold tracking-[-0.02em]">{label}</span>}
    </div>
  );
}
