import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  className?: string | undefined;
}

/** Shared content width, gutters, and vertical rhythm for protected pages. */
export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl space-y-6 px-4 py-4 sm:px-6 sm:py-6", className)}>
      {children}
    </div>
  );
}
