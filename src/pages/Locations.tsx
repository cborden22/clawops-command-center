import { Skeleton } from "@/components/ui/skeleton";
import * as React from "react";
import { useEffect } from "react";
import { useSyncedTab } from "@/hooks/useSyncedTab";
import { LocationTrackerComponent } from "@/components/LocationTrackerComponent";
import { MachinesManager } from "@/components/MachinesManager";
import { CommissionSummaryGenerator } from "@/components/CommissionSummaryGenerator";
import { CommissionsOwedList } from "@/components/commissions/CommissionsOwedList";
import { AgreementGenerator } from "@/components/AgreementGenerator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Gamepad2, Map, Receipt, FileText, HandCoins, Plus, MoreHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSearchParams } from "@/lib/router-compat";
import { useLocations } from "@/hooks/useLocationsDB";
import { useMobileRefresh } from "@/contexts/MobileRefreshContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { PageHeader } from "@/components/shared/PageHeader";
import { BulkLocationExportDialog } from "@/components/locations/BulkLocationExportDialog";

const LocationMap = React.lazy(() => import("./LocationMap"));

class MapErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-4 text-muted-foreground">
          <p>Failed to load the map. Please try refreshing.</p>
          <button className="text-primary underline" onClick={() => this.setState({ hasError: false })}>Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}

const LOCATION_TABS = ["locations", "machines", "map", "commissions", "agreements"] as const;

const Locations = () => {
  const [activeTab, setActiveTab] = useSyncedTab("locations", LOCATION_TABS);
  const { refetch } = useLocations();
  const isMobile = useIsMobile();
  const { registerRefresh, unregisterRefresh } = useMobileRefresh();
  const [, setSearchParams] = useSearchParams();
  const [exportOpen, setExportOpen] = React.useState(false);

  useEffect(() => {
    if (isMobile) {
      registerRefresh("locations", refetch);
      return () => unregisterRefresh("locations");
    }
    return undefined;
  }, [isMobile, registerRefresh, unregisterRefresh, refetch]);

  return (
    <div className="space-y-6">
        <PageHeader
          title="Locations"
          className="flex-row items-center justify-between"
          actions={
            <>
              <Button className="h-11" onClick={() => setSearchParams({ tab: "locations", new: "1" })}>
                <Plus className="h-4 w-4 mr-1.5" />Add location
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="h-11 w-11" aria-label="More location actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setExportOpen(true)}><Download className="h-4 w-4 mr-2" />Bulk export</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <BulkLocationExportDialog open={exportOpen} onOpenChange={setExportOpen} hideTrigger />
            </>
          }
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div>
            <TabsList className="bg-muted/50 grid grid-cols-5 w-full gap-0.5 p-1 h-auto">
              <TabsTrigger value="locations" className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm whitespace-nowrap px-1 sm:px-4 py-1.5 min-h-[44px]">
                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="sm:hidden">List</span><span className="hidden sm:inline">Locations</span>
              </TabsTrigger>
              <TabsTrigger value="machines" className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm whitespace-nowrap px-1 sm:px-4 py-1.5 min-h-[44px]">
                <Gamepad2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Machines</span>
              </TabsTrigger>
              <TabsTrigger value="map" className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm whitespace-nowrap px-1 sm:px-4 py-1.5 min-h-[44px]">
                <Map className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Map</span>
              </TabsTrigger>
              <TabsTrigger value="commissions" className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm whitespace-nowrap px-1 sm:px-4 py-1.5 min-h-[44px]">
                <Receipt className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="sm:hidden">Pay</span><span className="hidden sm:inline">Commissions</span>
              </TabsTrigger>
              <TabsTrigger value="agreements" className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm whitespace-nowrap px-1 sm:px-4 py-1.5 min-h-[44px]">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="sm:hidden">Docs</span><span className="hidden sm:inline">Agreements</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="locations">
            <LocationTrackerComponent />
          </TabsContent>

          <TabsContent value="machines">
            <MachinesManager />
          </TabsContent>

          <TabsContent value="map">
            <MapErrorBoundary>
              <React.Suspense fallback={
                <div className="min-h-[40vh] flex items-center justify-center">
                  <Skeleton className="h-[60vh] w-full rounded-xl" />
                </div>
              }>
                <LocationMap />
              </React.Suspense>
            </MapErrorBoundary>
          </TabsContent>

          <TabsContent value="commissions" className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <HandCoins className="h-5 w-5 text-primary" />
                  Owed
                </CardTitle>
                <CardDescription>Mark outstanding commission statements paid without generating a report.</CardDescription>
              </CardHeader>
              <CardContent>
                <CommissionsOwedList />
              </CardContent>
            </Card>
            <CommissionSummaryGenerator />
          </TabsContent>

          <TabsContent value="agreements">
            <AgreementGenerator />
          </TabsContent>
        </Tabs>
    </div>
  );
};

export default Locations;
