import { useIsMobile } from "@/hooks/use-mobile";
import { labelTableCells } from "@/lib/tableLabels";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useRef, useCallback, useEffect } from "react";
import { format } from "date-fns";
import { MapPin, Cpu, DollarSign, Package, Car, Target, HandCoins } from "lucide-react";
import { CommissionPayoutReport } from "@/components/reports/CommissionPayoutReport";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DateRangeFilter } from "@/components/reports/DateRangeFilter";
import { LocationReports } from "@/components/reports/LocationReports";
import { MachineReports } from "@/components/reports/MachineReports";
import { FinancialReports } from "@/components/reports/FinancialReports";
import { InventoryReports } from "@/components/reports/InventoryReports";
import { RoutesReports } from "@/components/reports/RoutesReports";
import { WinRateReports } from "@/components/reports/WinRateReports";
import { useReportsData, DateRange, getDateRangeFromPreset } from "@/hooks/useReportsData";
import { handleExport, ExportType } from "@/utils/csvExport";
import { generatePDFFromHTML } from "@/utils/pdfGenerator";
import { toast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/shared/PageHeader";

export default function Reports() {
  const [dateRange, setDateRange] = useState<DateRange>(() => 
    getDateRangeFromPreset("this_month")
  );
  const [activeTab, setActiveTab] = useState("locations");
  const reportContentRef = useRef<HTMLDivElement>(null);
  const reportData = useReportsData(dateRange);
  const isMobile = useIsMobile();

  useEffect(() => {
    const root = reportContentRef.current;
    if (!root) return;
    labelTableCells(root);
    const obs = new MutationObserver(() => labelTableCells(root));
    obs.observe(root, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  const handleExportCSV = (exportType: ExportType) => {
    const dateStr = format(dateRange.start, "yyyy-MM-dd") + "_" + format(dateRange.end, "yyyy-MM-dd");
    handleExport(exportType, reportData, dateStr);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = useCallback(async () => {
    if (!reportContentRef.current) return;
    const dateStr = format(dateRange.start, "MMM-d-yyyy") + "_to_" + format(dateRange.end, "MMM-d-yyyy");
    try {
      await generatePDFFromHTML(reportContentRef.current.innerHTML, {
        filename: `ClawOps-Report-${activeTab}-${dateStr}.pdf`,
        orientation: "landscape",
      });
      toast({ title: "PDF Exported", description: "Report saved as PDF." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate PDF.", variant: "destructive" });
    }
  }, [dateRange, activeTab]);

  const tabs = [
    { value: "locations", label: "Locations", icon: MapPin },
    { value: "machines", label: "Machines", icon: Cpu },
    { value: "financial", label: "Financial", icon: DollarSign },
    { value: "commissions", label: "Commissions", icon: HandCoins },
    { value: "inventory", label: "Inventory", icon: Package },
    { value: "routes", label: "Routes", icon: Car },
    { value: "winrate", label: "Win rate", icon: Target },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" />

      <DateRangeFilter
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExportCSV={handleExportCSV}
        onPrint={handlePrint}
        onExportPDF={handleExportPDF}
      />

      <p className="text-xs text-muted-foreground mb-4">
        Showing {format(dateRange.start, "MMM d, yyyy")} – {format(dateRange.end, "MMM d, yyyy")}
      </p>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        {isMobile ? (
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="h-11" aria-label="Report">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tabs.map((tab) => <SelectItem key={tab.value} value={tab.value}>{tab.label}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : (
        <div className="overflow-x-auto scrollbar-hide">
          <TabsList className="inline-flex w-auto min-w-full justify-start h-auto p-1 gap-0.5 bg-muted/50">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 whitespace-nowrap text-xs sm:text-sm data-[state=active]:bg-background"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>
        )}


        <div ref={reportContentRef}>

        <TabsContent value="locations" className="mt-6">
          <LocationReports data={reportData} />
        </TabsContent>

        <TabsContent value="machines" className="mt-6">
          <MachineReports data={reportData} />
        </TabsContent>

        <TabsContent value="financial" className="mt-6">
          <FinancialReports data={reportData} />
        </TabsContent>

        <TabsContent value="commissions" className="mt-6">
          <CommissionPayoutReport data={reportData} />
        </TabsContent>

        <TabsContent value="inventory" className="mt-6">
          <InventoryReports data={reportData} />
        </TabsContent>

        <TabsContent value="routes" className="mt-6">
          <RoutesReports data={reportData} />
        </TabsContent>

        <TabsContent value="winrate" className="mt-6">
          <WinRateReports data={reportData} />
        </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
