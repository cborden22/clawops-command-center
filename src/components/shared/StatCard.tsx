import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string | undefined;
  icon?: LucideIcon | undefined;
  tone?: "default" | "success" | "warning" | "destructive" | "info" | undefined;
  trend?: "up" | "down" | "neutral" | undefined;
  trendValue?: string | undefined;
  className?: string | undefined;
  onClick?: (() => void) | undefined;
  children?: ReactNode | undefined;
}

const trendTone: Record<NonNullable<StatCardProps["trend"]>, string> = {
  up: "text-success",
  down: "text-destructive",
  neutral: "text-muted-foreground",
};

/** Flat, compact metric card shared by all operational pages. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  trendValue,
  className,
  onClick,
  children,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "h-full",
        onClick && "cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50",
        className,
      )}
      onClick={onClick}
    >
      <CardContent className="flex h-full min-w-0 flex-col p-4">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <p className="min-w-0 text-sm font-medium leading-snug text-muted-foreground">{label}</p>
          {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
        </div>
        <p className="mt-2 truncate text-2xl font-semibold tracking-[-0.02em] tabular-nums">
          {value}
        </p>
        {(hint || trendValue) && (
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {trendValue && <span className={cn("font-medium", trend && trendTone[trend])}>{trendValue} </span>}
            {hint}
          </p>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
