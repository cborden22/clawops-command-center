import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Check, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/hooks/use-toast";
import { useLocations } from "@/hooks/useLocationsDB";
import { cn, formatCurrency } from "@/lib/utils";
import { getOwedCommissionRows, getOwedCommissionTotal, type OwedCommissionRow } from "./commissionOwed";

interface CommissionsOwedListProps {
  locationId?: string | undefined;
  limit?: number | undefined;
  compact?: boolean | undefined;
  searchQuery?: string | undefined;
  priorityLocationIds?: string[] | undefined;
}

const parseDateOnly = (value: string) => new Date(`${value}T00:00:00`);

export function formatCommissionPeriod(startDate: string, endDate: string) {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  const startLabel = format(start, start.getFullYear() === end.getFullYear() ? "MMM d" : "MMM d, yyyy");
  return `${startLabel} – ${format(end, "MMM d, yyyy")}`;
}

export function CommissionsOwedList({
  locationId,
  limit,
  compact = false,
  searchQuery = "",
  priorityLocationIds = [],
}: CommissionsOwedListProps) {
  const { locations, isLoaded, toggleCommissionPaid } = useLocations();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [exitingId, setExitingId] = useState<string | null>(null);

  const rows = useMemo(
    () => getOwedCommissionRows(locations, { locationId, searchQuery, priorityLocationIds }),
    [locations, locationId, searchQuery, priorityLocationIds],
  );
  const visibleRows = limit === undefined ? rows : rows.slice(0, limit);
  const totalOwed = getOwedCommissionTotal(rows);

  const handleMarkPaid = async (row: OwedCommissionRow) => {
    if (pendingId) return;

    const { id, commissionAmount } = row.summary;
    setPendingId(id);
    setExitingId(id);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) await new Promise((resolve) => window.setTimeout(resolve, 160));

    const success = await toggleCommissionPaid(id, true);
    setPendingId(null);
    setExitingId(null);
    if (!success) return;

    const paymentToast = toast({
      title: `Marked paid · ${row.locationName} · ${formatCurrency(commissionAmount)}`,
      duration: 6000,
      action: (
        <ToastAction
          altText={`Undo marking ${row.locationName} commission paid`}
          onClick={async () => {
            const restored = await toggleCommissionPaid(id, false);
            if (restored) paymentToast.dismiss();
          }}
        >
          Undo
        </ToastAction>
      ),
    });
  };

  if (!isLoaded) {
    return (
      <div className="space-y-3" aria-label="Loading unpaid commissions">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center text-center", compact ? "py-5" : "py-8")}>
        <CheckCircle2 className="h-8 w-8 text-primary mb-2" />
        <p className="text-sm font-medium">
          {searchQuery.trim() ? "No matching unpaid commissions" : "All commissions are paid up"}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", compact && "space-y-2")}>
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground tabular-nums">{formatCurrency(totalOwed)}</span>
        {" "}owed across {rows.length} statement{rows.length === 1 ? "" : "s"}
      </p>

      <ul className={cn("space-y-2", compact && "space-y-1.5")} aria-label="Unpaid commission statements">
        {visibleRows.map((row) => {
          const isPending = pendingId === row.summary.id;
          return (
            <li
              key={row.summary.id}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-3 motion-safe:transition-all motion-safe:duration-150",
                compact ? "py-2.5" : "py-3",
                exitingId === row.summary.id && "translate-x-3 opacity-0",
              )}
            >
              <p className="col-span-full min-w-0 text-base font-medium leading-6 line-clamp-2">{row.locationName}</p>
              <div className="min-w-0 self-center">
                <p className="text-sm text-muted-foreground">
                  {formatCommissionPeriod(row.summary.startDate, row.summary.endDate)}
                </p>
                <p className="text-base font-semibold tabular-nums">
                  {formatCurrency(row.summary.commissionAmount)}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-11 shrink-0 self-center rounded-full px-4"
                disabled={pendingId !== null}
                onClick={() => void handleMarkPaid(row)}
                aria-label={`Mark ${row.locationName} commission paid`}
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>{isPending ? "Saving" : "Paid"}</span>
              </Button>
            </li>
          );
        })}
      </ul>

      {limit !== undefined && rows.length > visibleRows.length && (
        <p className="text-xs text-muted-foreground">
          Showing {visibleRows.length} of {rows.length} unpaid statements
        </p>
      )}
    </div>
  );
}
