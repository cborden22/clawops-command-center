import { useEffect, useState } from "react";
import { RevenueTrackerComponent } from "@/components/RevenueTrackerComponent";
import { useRevenueEntries } from "@/hooks/useRevenueEntriesDB";
import { useRecurringRevenue } from "@/hooks/useRecurringRevenue";
import { useMobileRefresh } from "@/contexts/MobileRefreshContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Plus, Zap } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/shared/PageHeader";

const RevenueTracker = () => {
  const { refetch } = useRevenueEntries();
  const { dueCount, generateDueEntries } = useRecurringRevenue();
  const isMobile = useIsMobile();
  const { registerRefresh, unregisterRefresh } = useMobileRefresh();
  const [isGenerating, setIsGenerating] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  // Register mobile refresh callback
  useEffect(() => {
    if (isMobile) {
      registerRefresh("revenue", refetch);
      return () => unregisterRefresh("revenue");
    }
    return undefined;
  }, [isMobile, registerRefresh, unregisterRefresh, refetch]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    const count = await generateDueEntries();
    setIsGenerating(false);
    if (count > 0) {
      toast({ title: "Entries generated", description: `${count} revenue entries created.` });
      refetch();
    } else {
      toast({ title: "No due entries", description: "All recurring entries are up to date." });
    }
  };

  return (
    <div className="space-y-6">
        <PageHeader
          title="Revenue"
          className="flex-row items-center justify-between"
          actions={<Button onClick={() => setLogOpen(true)} className="h-11"><Plus className="h-4 w-4 mr-1.5" />Log entry</Button>}
        />

        {dueCount > 0 && (
          <Alert className="mb-4 border-primary/30 bg-primary/5">
            <AlertDescription className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Zap className="h-4 w-4 text-primary" />
                {dueCount} recurring {dueCount === 1 ? "entry is" : "entries are"} due
              </span>
              <Button size="sm" onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? "Generating..." : "Generate"}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <RevenueTrackerComponent logOpen={logOpen} onLogOpenChange={setLogOpen} />
    </div>
  );
};

export default RevenueTracker;
