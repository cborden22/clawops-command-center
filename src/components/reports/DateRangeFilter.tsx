import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, ChevronDown, Download, Printer, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { DateRange, DateRangePreset, getDateRangeFromPreset } from "@/hooks/useReportsData";
import { ExportType } from "@/utils/csvExport";

interface DateRangeFilterProps {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  onExportCSV?: ((exportType: ExportType) => void) | undefined;
  onPrint?: (() => void) | undefined;
  onExportPDF?: (() => void) | undefined;
}

const presetLabels: Record<DateRangePreset, string> = {
  today: "Today",
  this_week: "This week",
  this_month: "This month",
  last_month: "Last month",
  this_quarter: "This quarter",
  this_year: "This year",
  all_time: "All time",
  custom: "Custom range",
};

export function DateRangeFilter({
  dateRange,
  onDateRangeChange,
  onExportCSV,
  onPrint,
  onExportPDF,
}: DateRangeFilterProps) {
  const [customStart, setCustomStart] = useState<Date | undefined>(dateRange.start);
  const [customEnd, setCustomEnd] = useState<Date | undefined>(dateRange.end);

  const handlePresetChange = (preset: DateRangePreset) => {
    if (preset === "custom") {
      onDateRangeChange({
        start: customStart || dateRange.start,
        end: customEnd || dateRange.end,
        preset: "custom",
      });
    } else {
      onDateRangeChange(getDateRangeFromPreset(preset));
    }
  };

  const handleCustomDateChange = (start?: Date | undefined, end?: Date | undefined) => {
    if (start) setCustomStart(start);
    if (end) setCustomEnd(end);
    
    onDateRangeChange({
      start: start || customStart || dateRange.start,
      end: end || customEnd || dateRange.end,
      preset: "custom",
    });
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-6">
      <div className="flex flex-wrap gap-2 items-center">
        <Select
          value={dateRange.preset}
          onValueChange={(value) => handlePresetChange(value as DateRangePreset)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Select range" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(presetLabels).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {dateRange.preset === "custom" && (
          <div className="flex gap-2 items-center">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "justify-start text-left font-normal",
                    !customStart && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customStart ? format(customStart, "MMM d, yyyy") : "Start"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customStart}
                  onSelect={(date) => handleCustomDateChange(date, undefined)}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            <span className="text-muted-foreground">to</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "justify-start text-left font-normal",
                    !customEnd && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customEnd ? format(customEnd, "MMM d, yyyy") : "End"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customEnd}
                  onSelect={(date) => handleCustomDateChange(undefined, date)}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        <span className="text-sm text-muted-foreground hidden sm:inline">
          {format(dateRange.start, "MMM d, yyyy")} - {format(dateRange.end, "MMM d, yyyy")}
        </span>
      </div>

      <div className="flex gap-2">
        {onExportCSV && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export CSV
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover p-0">
              <ScrollArea className="h-[400px]">
                <div className="p-1">
                  <DropdownMenuLabel>Locations</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("location_breakdown")}>
                Location Breakdown
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("top_locations")}>
                Top Performers
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("location_profit")}>
                Profitability Report
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Machines</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("machine_performance")}>
                Machine Performance
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("hot_cold_analysis")}>
                Hot/Cold Analysis
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Financial</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("financial_summary")}>
                Income & Expenses
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("expense_categories")}>
                Expense Categories
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("commission_payouts")}>
                Commission Payouts
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Inventory</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("inventory_status")}>
                Inventory Status
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("stock_usage")}>
                Stock Usage
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("low_stock")}>
                Low Stock Items
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Routes</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("mileage_log")}>
                Mileage Log
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("vehicle_summary")}>
                Vehicle Summary
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExportCSV("miles_by_purpose")}>
                Miles by Purpose
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Win rate</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExportCSV("win_rate_machines")}>
                Machine Win Rates
              </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onExportCSV("win_rate_locations")}>
                    Location Win Rates
                  </DropdownMenuItem>
                </div>
              </ScrollArea>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {onExportPDF && (
          <Button variant="outline" size="sm" onClick={onExportPDF}>
            <FileDown className="h-4 w-4 mr-2" />
            PDF
          </Button>
        )}
        {onPrint && (
          <Button variant="outline" size="sm" onClick={onPrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
        )}
      </div>
    </div>
  );
}
