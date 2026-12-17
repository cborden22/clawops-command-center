import { QuickCollectionFlow } from "@/components/collections/QuickCollectionFlow";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  CalendarIcon, Plus, Trash2, TrendingUp, TrendingDown, DollarSign, 
  MapPin, AlertCircle, ArrowUpCircle, ArrowDownCircle, Wallet,
  Download, Building2, Paperclip, FileImage, X, ExternalLink, Receipt, Eye, Loader2, Coins, Pencil, CalendarRange, RefreshCw
} from "lucide-react";
import { 
  format, subDays, startOfMonth, endOfMonth, isWithinInterval, 
  startOfWeek, endOfWeek, subWeeks, startOfYear, endOfYear, subYears,
  startOfQuarter, endOfQuarter, subQuarters, differenceInDays, addDays, addWeeks, addMonths, addYears
} from "date-fns";
import { StatCard } from "@/components/shared/StatCard";
import { cn, formatCurrency } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { toast } from "@/hooks/use-toast";
import { useLocations } from "@/hooks/useLocationsDB";
import { useMachineTypesDB } from "@/hooks/useMachineTypesDB";
import { useRevenueEntries, EntryType, RevenueEntry } from "@/hooks/useRevenueEntriesDB";
import { SkeletonGrid, SkeletonList } from "@/components/shared/SkeletonGrid";
import { EmptyState } from "@/components/shared/EmptyState";
import { useMachineCollections } from "@/hooks/useMachineCollections";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useReceiptViewer } from "@/hooks/useReceiptViewer";
import { ReceiptModal } from "@/components/shared/ReceiptModal";
import { ListSizeSelector, useListSize, ListSize } from "@/components/shared/ListSizeSelector";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Switch } from "@/components/ui/switch";
import { spreadEntryAcrossDateRange } from "@/utils/revenueAccrual";

type FilterPeriod = 
  | "past7days" 
  | "past30days" 
  | "lastWeek" 
  | "thisWeek" 
  | "lastMonth" 
  | "thisMonth" 
  | "lastQuarter"
  | "thisQuarter"
  | "lastYear" 
  | "thisYear" 
  | "custom" 
  | "all";

// Location-specific expense categories
const LOCATION_EXPENSE_CATEGORIES = [
  "Prize Restock",
  "Maintenance",
  "Commission Payout",
  "Supplies",
  "Transportation",
  "Other",
];

// Business-wide expense categories (not tied to a location)
const BUSINESS_EXPENSE_CATEGORIES = [
  "Software/Subscriptions",
  "Insurance",
  "Vehicle Costs",
  "Office Supplies",
  "Equipment Purchase",
  "Business License/Fees",
  "Marketing",
  "Professional Services",
  "Other Business Expense",
];

interface RevenueTrackerComponentProps {
  logOpen?: boolean | undefined;
  onLogOpenChange?: ((open: boolean) => void) | undefined;
}

export function RevenueTrackerComponent({ logOpen = false, onLogOpenChange }: RevenueTrackerComponentProps = {}) {
  const isMobile = useIsMobile();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const { user } = useAuth();
  const { activeLocations, getLocationById, isLoaded } = useLocations();
  const { machineTypeOptions } = useMachineTypesDB();
  const { entries, addEntry, updateEntry, deleteEntry, isLoaded: entriesLoaded } = useRevenueEntries();
  const { addCollection, calculateCollectionWinRate, formatWinRate, formatOdds, formatPlays, compareToExpected, QUARTER_VALUE } = useMachineCollections();
  
  // Form state
  const [entryType, setEntryType] = useState<EntryType>("income");
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [isBusinessExpense, setIsBusinessExpense] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<string>("all");
  const [entryDate, setEntryDate] = useState<Date>(new Date());
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [receiptsDialogOpen, setReceiptsDialogOpen] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState("monthly");
  
  // Collection metrics state (for income entries)
  const [coinsInserted, setCoinsInserted] = useState("");
  const [prizesWon, setPrizesWon] = useState("");
  const [spreadRevenue, setSpreadRevenue] = useState(true);
  
  const [selectedReceiptModal, setSelectedReceiptModal] = useState<{
    path: string;
    entryId: string;
    details: { date: string; amount: number; category?: string | undefined; location?: string | undefined };
  } | null>(null);
  
  // Use shared receipt viewer hook
  const { viewReceipt, downloadReceipt, loadingReceiptId } = useReceiptViewer();
  
  // Edit dialog state
  const [editingEntry, setEditingEntry] = useState<RevenueEntry | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editDate, setEditDate] = useState<Date>(new Date());
  const [editAmount, setEditAmount] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editMachineType, setEditMachineType] = useState("all");
  const [editNotes, setEditNotes] = useState("");
  const [isEditSaving, setIsEditSaving] = useState(false);
  
  // Filter state
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>("past30days");
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [filterType, setFilterType] = useState<"all" | EntryType | "business">("all");
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>();
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>();
  
  // List size state for pagination
  const [entriesListSize, setEntriesListSize] = useListSize("revenue-entries-list-size", 20);
  const [entriesPage, setEntriesPage] = useState(1);

  // Get expense categories based on whether it's a business expense or location expense
  const expenseCategories = isBusinessExpense ? BUSINESS_EXPENSE_CATEGORIES : LOCATION_EXPENSE_CATEGORIES;

  // Get machines for selected location
  const selectedLocationData = selectedLocation ? getLocationById(selectedLocation) : null;
  const selectedLocationLastCollection = selectedLocationData?.lastCollectionDate 
    ? new Date(selectedLocationData.lastCollectionDate) 
    : null;
  const locationMachines = selectedLocationData?.machines || [];
  
  // Get selected machine data for win rate comparison (includes costPerPlay)
  const selectedMachineData = selectedMachine !== "all" 
    ? locationMachines.find(m => m.type === selectedMachine) 
    : null;
  
  // Get cost per play from selected machine (defaults to $0.50)
  const costPerPlay = selectedMachineData?.costPerPlay || 0.50;
  
  // Calculate dollar amount from quarters (coins = quarters)
  const calculatedAmount = coinsInserted 
    ? (parseInt(coinsInserted) || 0) * QUARTER_VALUE 
    : null;
    
  // Calculate total plays based on cost per play
  const totalPlays = calculatedAmount !== null && costPerPlay > 0
    ? calculatedAmount / costPerPlay
    : 0;
  
  // Calculate TRUE win rate for current collection input (using costPerPlay)
  const currentCollectionStats = coinsInserted && prizesWon && selectedMachineData
    ? calculateCollectionWinRate(parseInt(coinsInserted) || 0, parseInt(prizesWon) || 0, costPerPlay)
    : null;

  const uploadReceipt = async (file: File): Promise<string | null> => {
    if (!user) return null;
    
    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, file);
    
    if (uploadError) {
      console.error("Receipt upload error:", uploadError);
      throw uploadError;
    }
    
    // Return just the file path, not a public URL (bucket is private)
    return filePath;
  };

  // Generate a signed URL for viewing a receipt (handles both old full URLs and new paths)
  const handleViewReceipt = async (entryId: string, receiptPath: string) => {
    viewReceipt(entryId, receiptPath);
  };
  
  // Get entries with receipts for the gallery
  const entriesWithReceipts = entries.filter(e => e.receiptUrl);
  
  // Open receipt in modal with details
  const openReceiptModal = (entry: typeof entries[0]) => {
    if (!entry.receiptUrl) return;
    setSelectedReceiptModal({
      path: entry.receiptUrl,
      entryId: entry.id,
      details: {
        date: format(entry.date, "MMM d, yyyy"),
        amount: entry.amount,
        category: entry.category,
        location: entry.locationId ? getLocationById(entry.locationId)?.name : "Business Expense",
      },
    });
  };

  const handleAddEntry = async () => {
    // When machine is selected, use calculated amount from coins; otherwise use entered amount
    const finalAmount = entryType === "income" && selectedMachine !== "all" && calculatedAmount !== null
      ? calculatedAmount
      : parseFloat(amount);
      
    // For income, require location; for expense, allow business-level (no location)
    if (entryType === "income" && !selectedLocation) return;
    if (entryType === "income" && selectedMachine !== "all" ? !coinsInserted : !amount) return;
    if (entryType === "expense" && !category) return;

    const locationId = isBusinessExpense ? "" : selectedLocation;
    
    let receiptUrl: string | undefined;
    
    // Upload receipt if present (only for expenses)
    if (receiptFile && entryType === "expense") {
      setIsUploadingReceipt(true);
      try {
        receiptUrl = (await uploadReceipt(receiptFile)) || undefined;
      } catch (error) {
        toast({ 
          title: "Receipt Upload Failed", 
          description: "Entry will be saved without receipt.",
          variant: "destructive" 
        });
      }
      setIsUploadingReceipt(false);
    }
    
    // Calculate service period for income entries with spread enabled
    let servicePeriodStart: Date | undefined;
    let servicePeriodEnd: Date | undefined;
    if (entryType === "income" && spreadRevenue && selectedLocation) {
      servicePeriodEnd = entryDate;
      servicePeriodStart = selectedLocationLastCollection && selectedLocationLastCollection < entryDate
        ? selectedLocationLastCollection
        : entryDate;
    }
    
    const newEntry = await addEntry({
      type: entryType,
      locationId,
      machineType: selectedMachine !== "all" ? selectedMachine : undefined,
      date: entryDate,
      amount: finalAmount,
      category: entryType === "expense" ? category : undefined,
      notes: notes.trim(),
      receiptUrl,
      servicePeriodStart,
      servicePeriodEnd,
    });
    
    // Save collection metrics if income entry with machine and metrics provided
    if (entryType === "income" && selectedMachine !== "all" && selectedMachineData?.id && (coinsInserted || prizesWon)) {
      await addCollection({
        locationId: selectedLocation,
        machineId: selectedMachineData.id,
        revenueEntryId: newEntry?.id,
        collectionDate: entryDate,
        coinsInserted: parseInt(coinsInserted) || 0,
        prizesWon: parseInt(prizesWon) || 0,
      });
    }
    
    // Create recurring_revenue record if recurring checkbox is checked
    if (isRecurring && user) {
      const getNextDate = (date: Date, freq: string): string => {
        if (freq === "weekly") return format(addDays(date, 7), "yyyy-MM-dd");
        if (freq === "biweekly") return format(addDays(date, 14), "yyyy-MM-dd");
        if (freq === "yearly") return format(addYears(date, 1), "yyyy-MM-dd");
        return format(addMonths(date, 1), "yyyy-MM-dd");
      };
      
      await supabase.from("recurring_revenue").insert({
        user_id: user.id,
        location_id: locationId || null,
        amount: finalAmount,
        frequency: recurringFrequency,
        category: entryType === "expense" ? category : "Flat Fee",
        next_due_date: getNextDate(entryDate, recurringFrequency),
        is_active: true,
        notes: notes.trim() || null,
      });
    }
    
    setAmount("");
    onLogOpenChange?.(false);
    setNotes("");
    setCategory("");
    setSelectedMachine("all");
    setReceiptFile(null);
    setCoinsInserted("");
    setPrizesWon("");
    setIsRecurring(false);
    
    const loc = locationId ? getLocationById(locationId) : null;
    toast({ 
      title: entryType === "income" ? "Income Logged" : "Expense Logged",
      description: `${formatCurrency(finalAmount)} ${entryType} recorded${loc ? ` for ${loc.name}` : " as business expense"}`
    });
  };

  const handleDeleteEntry = async (id: string) => {
    await deleteEntry(id);
    toast({ title: "Entry Removed" });
  };

  // Open edit dialog with entry data
  const handleOpenEditDialog = (entry: RevenueEntry) => {
    setEditingEntry(entry);
    setEditDate(entry.date);
    setEditAmount(entry.amount.toString());
    setEditLocation(entry.locationId || "business-expense");
    setEditCategory(entry.category || "");
    setEditMachineType(entry.machineType || "all");
    setEditNotes(entry.notes || "");
    setIsEditDialogOpen(true);
  };

  // Handle edit submission
  const handleEditEntry = async () => {
    if (!editingEntry) return;
    
    // Validate based on entry type
    if (editingEntry.type === "income" && editLocation === "business-expense") {
      toast({ title: "Error", description: "Income entries require a location.", variant: "destructive" });
      return;
    }
    if (editingEntry.type === "expense" && !editCategory) {
      toast({ title: "Error", description: "Expense entries require a category.", variant: "destructive" });
      return;
    }
    if (!editAmount || parseFloat(editAmount) <= 0) {
      toast({ title: "Error", description: "Please enter a valid amount.", variant: "destructive" });
      return;
    }
    
    setIsEditSaving(true);
    
    const updates: Partial<Omit<RevenueEntry, "id">> = {
      date: editDate,
      amount: parseFloat(editAmount),
      locationId: editLocation === "business-expense" ? "" : editLocation,
      category: editingEntry.type === "expense" ? editCategory : undefined,
      machineType: editingEntry.type === "income" && editMachineType !== "all" ? editMachineType : undefined,
      notes: editNotes,
    };
    
    const result = await updateEntry(editingEntry.id, updates);
    
    setIsEditSaving(false);
    
    if (result) {
      setIsEditDialogOpen(false);
      setEditingEntry(null);
      toast({ title: "Entry Updated", description: "Your changes have been saved." });
    }
  };

  // Export filtered entries to CSV
  const handleExport = () => {
    const dataToExport = filteredEntries;
    if (dataToExport.length === 0) {
      toast({ title: "No Data", description: "No entries to export for the selected filters.", variant: "destructive" });
      return;
    }

    const headers = ["Date", "Type", "Location", "Machine Type", "Amount", "Category", "Notes", "Service Period Start", "Service Period End"];
    const csvRows = [headers.join(",")];

    dataToExport.forEach(entry => {
      const locationName = entry.locationId ? getLocationName(entry.locationId) : "Business Expense";
      const machineType = entry.machineType ? getMachineLabel(entry.machineType) : "";
      const row = [
        format(entry.date, "yyyy-MM-dd"),
        entry.type,
        `"${locationName.replace(/"/g, '""')}"`,
        `"${machineType.replace(/"/g, '""')}"`,
        entry.amount.toFixed(2),
        entry.category || "",
        `"${(entry.notes || "").replace(/"/g, '""')}"`,
        entry.servicePeriodStart ? format(entry.servicePeriodStart, "yyyy-MM-dd") : "",
        entry.servicePeriodEnd ? format(entry.servicePeriodEnd, "yyyy-MM-dd") : "",
      ];
      csvRows.push(row.join(","));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    const range = getDateRange(filterPeriod);
    const startStr = range ? format(range.start, "yyyy-MM-dd") : "all";
    const endStr = range ? format(range.end, "yyyy-MM-dd") : "time";
    link.href = url;
    link.download = `revenue-export-${startStr}-to-${endStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({ title: "Export Complete", description: `Exported ${dataToExport.length} entries to CSV.` });
  };

  const getDateRange = (period: FilterPeriod): { start: Date; end: Date } | null => {
    const now = new Date();
    
    switch (period) {
      case "past7days":
        return { start: subDays(now, 7), end: now };
      case "past30days":
        return { start: subDays(now, 30), end: now };
      case "lastWeek":
        const lastWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 0 });
        return { start: startOfWeek(subWeeks(now, 1), { weekStartsOn: 0 }), end: lastWeekEnd };
      case "thisWeek":
        return { start: startOfWeek(now, { weekStartsOn: 0 }), end: endOfWeek(now, { weekStartsOn: 0 }) };
      case "lastMonth":
        const lastMonth = subDays(startOfMonth(now), 1);
        return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
      case "thisMonth":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "lastQuarter":
        const lastQ = subQuarters(now, 1);
        return { start: startOfQuarter(lastQ), end: endOfQuarter(lastQ) };
      case "thisQuarter":
        return { start: startOfQuarter(now), end: endOfQuarter(now) };
      case "lastYear":
        const lastYear = subYears(now, 1);
        return { start: startOfYear(lastYear), end: endOfYear(lastYear) };
      case "thisYear":
        return { start: startOfYear(now), end: endOfYear(now) };
      case "custom":
        if (customStartDate && customEndDate) {
          return { start: customStartDate, end: customEndDate };
        }
        return null;
      case "all":
      default:
        return null;
    }
  };

  const getFilteredEntries = () => {
    let filtered = [...entries];
    
    if (filterLocation === "business") {
      // Show only business expenses (no location)
      filtered = filtered.filter(e => !e.locationId);
    } else if (filterLocation !== "all") {
      filtered = filtered.filter(e => e.locationId === filterLocation);
    }
    
    if (filterType === "business") {
      // Filter for business expenses only
      filtered = filtered.filter(e => e.type === "expense" && !e.locationId);
    } else if (filterType !== "all") {
      filtered = filtered.filter(e => e.type === filterType);
    }
    
    const range = getDateRange(filterPeriod);
    if (range) {
      filtered = filtered.filter(e => isWithinInterval(e.date, { start: range.start, end: range.end }));
    }
    
    return filtered.sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  const filteredEntries = getFilteredEntries();
  
  // Use accrual-based income totals when a date range is active
  const range = getDateRange(filterPeriod);
  const totalIncome = useMemo(() => {
    if (!range) {
      return filteredEntries.filter(e => e.type === "income").reduce((sum, e) => sum + e.amount, 0);
    }
    // For entries with service periods, use pro-rata; for others use full amount if in range
    return entries
      .filter(e => e.type === "income")
      .reduce((sum, e) => {
        return sum + spreadEntryAcrossDateRange(e, range.start, range.end);
      }, 0);
  }, [filteredEntries, entries, range?.start?.getTime(), range?.end?.getTime()]);
  
  const totalExpenses = filteredEntries.filter(e => e.type === "expense").reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpenses;
  const incomeEntries = filteredEntries.filter(e => e.type === "income");
  const avgPerCollection = incomeEntries.length > 0 ? totalIncome / incomeEntries.length : 0;

  const chartData = filteredEntries
    .reduce((acc: { date: string; income: number; expenses: number }[], entry) => {
      const dateStr = format(entry.date, "MM/dd");
      const existing = acc.find(d => d.date === dateStr);
      if (existing) {
        if (entry.type === "income") existing.income += entry.amount;
        else existing.expenses += entry.amount;
      } else {
        acc.push({ 
          date: dateStr, 
          income: entry.type === "income" ? entry.amount : 0,
          expenses: entry.type === "expense" ? entry.amount : 0
        });
      }
      return acc;
    }, [])
    .reverse()
    .slice(-14);

  const locationPerformance = activeLocations.map(loc => {
    const locEntries = filteredEntries.filter(e => e.locationId === loc.id);
    const income = locEntries.filter(e => e.type === "income").reduce((sum, e) => sum + e.amount, 0);
    const expenses = locEntries.filter(e => e.type === "expense").reduce((sum, e) => sum + e.amount, 0);
    // Truncate long names for chart display
    const truncatedName = loc.name.length > 15 ? loc.name.substring(0, 12) + "..." : loc.name;
    return { name: truncatedName, fullName: loc.name, income, expenses, net: income - expenses };
  }).sort((a, b) => b.net - a.net).slice(0, 8); // Limit to top 8 locations

  const getLocationName = (id: string) => getLocationById(id)?.name || "Unknown";
  const getMachineLabel = (type: string) => machineTypeOptions.find(m => m.value === type)?.label || type;
  
  // Calculate business expenses total
  const businessExpenses = filteredEntries.filter(e => e.type === "expense" && !e.locationId);
  const totalBusinessExpenses = businessExpenses.reduce((sum, e) => sum + e.amount, 0);

  if (!isLoaded || !entriesLoaded) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={4} columns={4} />
        <SkeletonList count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total income"
          value={formatCurrency(totalIncome, { cents: false })}
          icon={ArrowUpCircle}
          tone="success"
        />
        <StatCard
          label="Total expenses"
          value={formatCurrency(totalExpenses, { cents: false })}
          icon={ArrowDownCircle}
          tone="destructive"
        />
        <StatCard
          label="Net profit"
          value={formatCurrency(netProfit, { cents: false })}
          icon={Wallet}
          tone={netProfit >= 0 ? "default" : "warning"}
        />
        <StatCard
          label="Avg collection"
          value={formatCurrency(avgPerCollection, { cents: false })}
          icon={TrendingUp}
        />
      </div>

      {isMobile ? (
        <Sheet open={logOpen} onOpenChange={(o) => onLogOpenChange?.(o)}>
          <SheetContent side="bottom" className="h-[92dvh] p-0 flex flex-col rounded-t-2xl">
            <SheetHeader className="px-4 pt-4 pb-2 text-left"><SheetTitle>Log entry</SheetTitle></SheetHeader>
            <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-8 space-y-4">
              {activeLocations.length === 0 ? (
                <div className="text-center py-6 px-4 rounded-xl bg-muted/30 border border-dashed border-muted-foreground/20">
                  <AlertCircle className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground font-medium">No locations yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1 mb-4">Add locations in the Location Tracker first</p>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/locations">Go to locations</Link>
                  </Button>
                </div>
              ) : (
                <>
                  {/* Entry Type Toggle */}
                  <Tabs value={entryType} onValueChange={(v) => setEntryType(v as EntryType)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="income" className="gap-2">
                        <ArrowUpCircle className="h-4 w-4" />
                        Income
                      </TabsTrigger>
                      <TabsTrigger value="expense" className="gap-2">
                        <ArrowDownCircle className="h-4 w-4" />
                        Expense
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                  {(entryType as string) === "income" ? (
                    <QuickCollectionFlow onDone={() => onLogOpenChange?.(false)} onExpense={() => setEntryType("expense" as EntryType)} />
                  ) : (<>

                  {/* Business Expense Toggle - Only for expenses */}
                  {entryType === "expense" && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Business Expense</span>
                      </div>
                      <Button
                        type="button"
                        variant={isBusinessExpense ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setIsBusinessExpense(!isBusinessExpense);
                          setCategory(""); // Reset category when toggling
                          if (!isBusinessExpense) {
                            setSelectedLocation("");
                            setSelectedMachine("all");
                          }
                        }}
                      >
                        {isBusinessExpense ? "Yes" : "No"}
                      </Button>
                    </div>
                  )}

                  {/* Location Select - Hide for business expenses */}
                  {(!isBusinessExpense || entryType === "income") && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Location</Label>
                      <Select value={selectedLocation} onValueChange={(v) => { setSelectedLocation(v); setSelectedMachine("all"); }}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeLocations.map(loc => (
                            <SelectItem key={loc.id} value={loc.id}>
                              <span className="flex items-center gap-2">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                {loc.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Coins Entry - Show when machine is selected */}
                  {entryType === "income" && selectedMachine !== "all" && selectedMachineData ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-2">
                          <Coins className="h-4 w-4" />
                          Coins Inserted
                        </Label>
                        <NumberInput
                          min="0"
                          value={coinsInserted}
                          onChange={(e) => setCoinsInserted(e.target.value)}
                          placeholder="0"
                          className="h-11 text-lg font-semibold text-center bg-background/50"
                        />
                        {calculatedAmount !== null && calculatedAmount > 0 && (
                          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">{coinsInserted} × {formatCurrency(QUARTER_VALUE)}</span>
                              <span className="text-lg font-bold text-primary">{formatCurrency(calculatedAmount)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Prizes Won */}
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Prizes Won (optional)</Label>
                        <NumberInput
                          min="0"
                          value={prizesWon}
                          onChange={(e) => setPrizesWon(e.target.value)}
                          placeholder="0"
                          className="h-10 bg-background/50"
                        />
                      </div>
                      
                      {currentCollectionStats && currentCollectionStats.trueWinRate > 0 && (
                        <div className="text-xs space-y-1 pt-1">
                          <p className="text-muted-foreground">
                            True Win Rate: <span className="font-medium text-foreground">{formatOdds(currentCollectionStats.trueOdds)} ({formatWinRate(currentCollectionStats.trueWinRate)})</span>
                          </p>
                          <p className="text-muted-foreground">
                            {formatPlays(currentCollectionStats.totalPlays)} plays → {prizesWon} prizes
                          </p>
                          {selectedMachineData.winProbability && (
                            <p className={cn(
                              "font-medium",
                              compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).status === "over" ? "text-warning" :
                              compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).status === "under" ? "text-success" :
                              "text-muted-foreground"
                            )}>
                              Expected: 1 in {selectedMachineData.winProbability} • {compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Machine Type (optional) - Hide for business expenses */}
                  {locationMachines.length > 0 && !isBusinessExpense && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Machine (optional)</Label>
                      <Select value={selectedMachine} onValueChange={setSelectedMachine}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="All machines" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Machines</SelectItem>
                          {locationMachines.map(m => (
                            <SelectItem key={m.type} value={m.type}>
                              {m.label} ({m.count})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal h-11 bg-background/50 hover:bg-background">
                          <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                          {format(entryDate, "PPP")}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={entryDate}
                          onSelect={(date) => date && setEntryDate(date)}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Expense Category - Dynamic based on business expense toggle */}
                  {entryType === "expense" && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  {(entryType === "expense" || selectedMachine === "all" || !selectedMachineData) && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Amount</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <NumberInput
                          step="0.01"
                          min="0"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="pl-9 h-11 bg-background/50 hover:bg-background transition-colors"
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Notes (optional)</Label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={entryType === "income" ? "e.g., Weekend collection" : "e.g., New prizes for claw"}
                      className="h-11 bg-background/50 hover:bg-background transition-colors"
                    />
                  </div>

                  {/* Spread Revenue Toggle - Only for income */}
                  {entryType === "income" && selectedLocation && (
                    <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CalendarRange className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Spread across service period</span>
                        </div>
                        <Switch
                          checked={spreadRevenue}
                          onCheckedChange={setSpreadRevenue}
                        />
                      </div>
                      {spreadRevenue && (
                        <p className="text-xs text-muted-foreground">
                          {selectedLocationLastCollection 
                            ? `Revenue will be spread from ${format(selectedLocationLastCollection, "MMM d")} to ${format(entryDate, "MMM d")} (${Math.max(1, Math.round((entryDate.getTime() - selectedLocationLastCollection.getTime()) / (1000 * 60 * 60 * 24)))} days)`
                            : "No previous collection date found — revenue will be assigned to the entry date only"}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Receipt Upload - Only for expenses */}
                  {entryType === "expense" && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Receipt (optional)</Label>
                      {receiptFile ? (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-border/50">
                          <FileImage className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm truncate flex-1">{receiptFile.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setReceiptFile(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-dashed border-border hover:bg-muted/50 transition-colors cursor-pointer">
                          <Paperclip className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Attach receipt image or PDF</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) setReceiptFile(file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                    )}
                  
                  {/* Recurring Checkbox */}
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="recurring-desktop"
                        checked={isRecurring}
                        onCheckedChange={(checked) => setIsRecurring(checked === true)}
                      />
                      <label htmlFor="recurring-desktop" className="text-sm font-medium flex items-center gap-1.5 cursor-pointer">
                        <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                        Make this recurring
                      </label>
                    </div>
                    {isRecurring && (
                      <Select value={recurringFrequency} onValueChange={setRecurringFrequency}>
                        <SelectTrigger className="h-9 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Biweekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  
                  <Button 
                    onClick={handleAddEntry}
                    className={cn(
                      "w-full h-11",
                      entryType === "income" 
                        ? "bg-success hover:bg-success text-primary-foreground" 
                        : "bg-destructive hover:bg-destructive text-primary-foreground"
                    )}
                    disabled={
                      isUploadingReceipt ||
                      (entryType === "income" && selectedMachine !== "all" ? !coinsInserted : !amount) || 
                      (entryType === "income" && !selectedLocation) ||
                      (entryType === "expense" && !category) ||
                      (entryType === "expense" && !isBusinessExpense && !selectedLocation)
                    }
                  >
                    {isUploadingReceipt ? (
                      <>Uploading...</>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add {entryType === "income" ? "income" : isBusinessExpense ? "business expense" : "expense"}
                      </>
                    )}
                  </Button>
                  </>)}
                </>
              )}
</div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={logOpen} onOpenChange={(o) => onLogOpenChange?.(o)}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
            <DialogHeader><DialogTitle>Log entry</DialogTitle></DialogHeader>
            <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
              {activeLocations.length === 0 ? (
                <div className="text-center py-6 px-4 rounded-xl bg-muted/30 border border-dashed border-muted-foreground/20">
                  <AlertCircle className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground font-medium">No locations yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1 mb-4">Add locations in the Location Tracker first</p>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/locations">Go to locations</Link>
                  </Button>
                </div>
              ) : (
                <>
                  {/* Entry Type Toggle */}
                  <Tabs value={entryType} onValueChange={(v) => setEntryType(v as EntryType)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="income" className="gap-2">
                        <ArrowUpCircle className="h-4 w-4" />
                        Income
                      </TabsTrigger>
                      <TabsTrigger value="expense" className="gap-2">
                        <ArrowDownCircle className="h-4 w-4" />
                        Expense
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                  {(entryType as string) === "income" ? (
                    <QuickCollectionFlow onDone={() => onLogOpenChange?.(false)} onExpense={() => setEntryType("expense" as EntryType)} />
                  ) : (<>

                  {/* Business Expense Toggle - Only for expenses */}
                  {entryType === "expense" && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Business Expense</span>
                      </div>
                      <Button
                        type="button"
                        variant={isBusinessExpense ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setIsBusinessExpense(!isBusinessExpense);
                          setCategory(""); // Reset category when toggling
                          if (!isBusinessExpense) {
                            setSelectedLocation("");
                            setSelectedMachine("all");
                          }
                        }}
                      >
                        {isBusinessExpense ? "Yes" : "No"}
                      </Button>
                    </div>
                  )}

                  {/* Location Select - Hide for business expenses */}
                  {(!isBusinessExpense || entryType === "income") && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Location</Label>
                      <Select value={selectedLocation} onValueChange={(v) => { setSelectedLocation(v); setSelectedMachine("all"); }}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeLocations.map(loc => (
                            <SelectItem key={loc.id} value={loc.id}>
                              <span className="flex items-center gap-2">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                {loc.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Coins Entry - Show when machine is selected */}
                  {entryType === "income" && selectedMachine !== "all" && selectedMachineData ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium flex items-center gap-2">
                          <Coins className="h-4 w-4" />
                          Coins Inserted
                        </Label>
                        <NumberInput
                          min="0"
                          value={coinsInserted}
                          onChange={(e) => setCoinsInserted(e.target.value)}
                          placeholder="0"
                          className="h-11 text-lg font-semibold text-center bg-background/50"
                        />
                        {calculatedAmount !== null && calculatedAmount > 0 && (
                          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">{coinsInserted} × {formatCurrency(QUARTER_VALUE)}</span>
                              <span className="text-lg font-bold text-primary">{formatCurrency(calculatedAmount)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Prizes Won */}
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Prizes Won (optional)</Label>
                        <NumberInput
                          min="0"
                          value={prizesWon}
                          onChange={(e) => setPrizesWon(e.target.value)}
                          placeholder="0"
                          className="h-10 bg-background/50"
                        />
                      </div>
                      
                      {currentCollectionStats && currentCollectionStats.trueWinRate > 0 && (
                        <div className="text-xs space-y-1 pt-1">
                          <p className="text-muted-foreground">
                            True Win Rate: <span className="font-medium text-foreground">{formatOdds(currentCollectionStats.trueOdds)} ({formatWinRate(currentCollectionStats.trueWinRate)})</span>
                          </p>
                          <p className="text-muted-foreground">
                            {formatPlays(currentCollectionStats.totalPlays)} plays → {prizesWon} prizes
                          </p>
                          {selectedMachineData.winProbability && (
                            <p className={cn(
                              "font-medium",
                              compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).status === "over" ? "text-warning" :
                              compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).status === "under" ? "text-success" :
                              "text-muted-foreground"
                            )}>
                              Expected: 1 in {selectedMachineData.winProbability} • {compareToExpected(currentCollectionStats.trueWinRate, selectedMachineData.winProbability).message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Machine Type (optional) - Hide for business expenses */}
                  {locationMachines.length > 0 && !isBusinessExpense && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Machine (optional)</Label>
                      <Select value={selectedMachine} onValueChange={setSelectedMachine}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="All machines" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Machines</SelectItem>
                          {locationMachines.map(m => (
                            <SelectItem key={m.type} value={m.type}>
                              {m.label} ({m.count})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal h-11 bg-background/50 hover:bg-background">
                          <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                          {format(entryDate, "PPP")}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={entryDate}
                          onSelect={(date) => date && setEntryDate(date)}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Expense Category - Dynamic based on business expense toggle */}
                  {entryType === "expense" && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Category</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="h-11 bg-background/50 hover:bg-background transition-colors">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  {(entryType === "expense" || selectedMachine === "all" || !selectedMachineData) && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Amount</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <NumberInput
                          step="0.01"
                          min="0"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="pl-9 h-11 bg-background/50 hover:bg-background transition-colors"
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Notes (optional)</Label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={entryType === "income" ? "e.g., Weekend collection" : "e.g., New prizes for claw"}
                      className="h-11 bg-background/50 hover:bg-background transition-colors"
                    />
                  </div>

                  {/* Spread Revenue Toggle - Only for income */}
                  {entryType === "income" && selectedLocation && (
                    <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CalendarRange className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Spread across service period</span>
                        </div>
                        <Switch
                          checked={spreadRevenue}
                          onCheckedChange={setSpreadRevenue}
                        />
                      </div>
                      {spreadRevenue && (
                        <p className="text-xs text-muted-foreground">
                          {selectedLocationLastCollection 
                            ? `Revenue will be spread from ${format(selectedLocationLastCollection, "MMM d")} to ${format(entryDate, "MMM d")} (${Math.max(1, Math.round((entryDate.getTime() - selectedLocationLastCollection.getTime()) / (1000 * 60 * 60 * 24)))} days)`
                            : "No previous collection date found — revenue will be assigned to the entry date only"}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Receipt Upload - Only for expenses */}
                  {entryType === "expense" && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Receipt (optional)</Label>
                      {receiptFile ? (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-border/50">
                          <FileImage className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm truncate flex-1">{receiptFile.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setReceiptFile(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 border border-dashed border-border hover:bg-muted/50 transition-colors cursor-pointer">
                          <Paperclip className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Attach receipt image or PDF</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) setReceiptFile(file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                    )}
                  
                  {/* Recurring Checkbox */}
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="recurring-desktop"
                        checked={isRecurring}
                        onCheckedChange={(checked) => setIsRecurring(checked === true)}
                      />
                      <label htmlFor="recurring-desktop" className="text-sm font-medium flex items-center gap-1.5 cursor-pointer">
                        <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                        Make this recurring
                      </label>
                    </div>
                    {isRecurring && (
                      <Select value={recurringFrequency} onValueChange={setRecurringFrequency}>
                        <SelectTrigger className="h-9 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Biweekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  
                  <Button 
                    onClick={handleAddEntry}
                    className={cn(
                      "w-full h-11",
                      entryType === "income" 
                        ? "bg-success hover:bg-success text-primary-foreground" 
                        : "bg-destructive hover:bg-destructive text-primary-foreground"
                    )}
                    disabled={
                      isUploadingReceipt ||
                      (entryType === "income" && selectedMachine !== "all" ? !coinsInserted : !amount) || 
                      (entryType === "income" && !selectedLocation) ||
                      (entryType === "expense" && !category) ||
                      (entryType === "expense" && !isBusinessExpense && !selectedLocation)
                    }
                  >
                    {isUploadingReceipt ? (
                      <>Uploading...</>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add {entryType === "income" ? "income" : isBusinessExpense ? "business expense" : "expense"}
                      </>
                    )}
                  </Button>
                  </>)}
                </>
              )}
</div>
          </DialogContent>
        </Dialog>
      )}

      <div className="space-y-6">
        <div className="space-y-6">
          {/* Filters */}
          <Card className="glass-card">
            <CardHeader className="py-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Filters</CardTitle>
              <div className="flex items-center gap-2">
                {entriesWithReceipts.length > 0 && (
                  <Dialog open={receiptsDialogOpen} onOpenChange={setReceiptsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Receipt className="h-4 w-4" />
                        Receipts ({entriesWithReceipts.length})
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Receipt className="h-5 w-5" />
                          All Receipts
                        </DialogTitle>
                      </DialogHeader>
                      <div className="flex-1 overflow-y-auto -mx-6 px-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
                          {entriesWithReceipts.map(entry => (
                            <div 
                              key={entry.id} 
                              className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer"
                              onClick={() => {
                                setReceiptsDialogOpen(false);
                                openReceiptModal(entry);
                              }}
                            >
                              <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                                <Paperclip className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm">{formatCurrency(entry.amount)}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {entry.locationId ? getLocationById(entry.locationId)?.name : "Business Expense"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {format(entry.date, "MMM d, yyyy")}
                                </p>
                              </div>
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            </div>
                          ))}
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
                <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[140px]">
                  <Label className="text-xs font-medium text-muted-foreground mb-2 block">Time period</Label>
                  <Select value={filterPeriod} onValueChange={(v: FilterPeriod) => { setFilterPeriod(v); setEntriesPage(1); }}>
                    <SelectTrigger className="h-10 bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="past7days">Past 7 days</SelectItem>
                      <SelectItem value="past30days">Last 30 days</SelectItem>
                      <SelectItem value="lastWeek">Last week</SelectItem>
                      <SelectItem value="thisWeek">This week</SelectItem>
                      <SelectItem value="lastMonth">Last month</SelectItem>
                      <SelectItem value="thisMonth">This month</SelectItem>
                      <SelectItem value="lastQuarter">Last quarter</SelectItem>
                      <SelectItem value="thisQuarter">This quarter</SelectItem>
                      <SelectItem value="lastYear">Last year</SelectItem>
                      <SelectItem value="thisYear">This year</SelectItem>
                      <SelectItem value="custom">Custom range</SelectItem>
                      <SelectItem value="all">All time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 min-w-[140px]">
                  <Label className="text-xs font-medium text-muted-foreground mb-2 block">Location</Label>
                  <Select value={filterLocation} onValueChange={(v) => { setFilterLocation(v); setEntriesPage(1); }}>
                    <SelectTrigger className="h-10 bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      <SelectItem value="business">Business expenses only</SelectItem>
                      {activeLocations.map(loc => (
                        <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 min-w-[120px]">
                  <Label className="text-xs font-medium text-muted-foreground mb-2 block">Type</Label>
                  <Select value={filterType} onValueChange={(v: "all" | EntryType | "business") => { setFilterType(v); setEntriesPage(1); }}>
                    <SelectTrigger className="h-10 bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      <SelectItem value="income">Income only</SelectItem>
                      <SelectItem value="expense">Expenses only</SelectItem>
                      <SelectItem value="business">Business expenses</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Custom Date Range */}
              {filterPeriod === "custom" && (
                <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-border/50">
                  <div className="flex-1 min-w-[150px]">
                    <Label className="text-xs font-medium text-muted-foreground mb-2 block">Start date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal h-10 bg-background/50">
                          <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                          {customStartDate ? format(customStartDate, "PP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={customStartDate}
                          onSelect={setCustomStartDate}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <Label className="text-xs font-medium text-muted-foreground mb-2 block">End date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal h-10 bg-background/50">
                          <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                          {customEndDate ? format(customEndDate, "PP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={customEndDate}
                          onSelect={setCustomEndDate}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Income vs Expenses Chart */}
          {chartData.length > 0 && (
            <Card className="glass-card overflow-hidden">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <TrendingUp className="h-4 w-4 text-primary" />
                  </div>
                  Income vs Expenses
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: chartData.length > 7 ? 50 : 20 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
                      <XAxis 
                        dataKey="date" 
                        className="text-xs" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                        interval={0}
                        angle={chartData.length > 7 ? -45 : 0}
                        textAnchor={chartData.length > 7 ? "end" : "middle"}
                        height={chartData.length > 7 ? 60 : 30}
                      />
                      <YAxis 
                        className="text-xs" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                        tickFormatter={(v) => v >= 1000 ? `${formatCurrency(v / 1000, { cents: false })}k` : formatCurrency(v, { cents: false })}
                        width={50}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number, name: string) => [formatCurrency(value), name === 'income' ? 'Income' : 'Expenses']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="income" 
                        stroke="hsl(142, 76%, 36%)"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(142, 76%, 36%)', strokeWidth: 2, r: chartData.length > 10 ? 2 : 4 }}
                        activeDot={{ r: 6 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="expenses" 
                        stroke="hsl(0, 84%, 60%)"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(0, 84%, 60%)', strokeWidth: 2, r: chartData.length > 10 ? 2 : 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-success" />
                    <span className="text-sm text-muted-foreground">Income</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-destructive" />
                    <span className="text-sm text-muted-foreground">Expenses</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Location Performance */}
          {locationPerformance.length > 0 && locationPerformance.some(l => l.income > 0 || l.expenses > 0) && (
            <Card className="glass-card overflow-hidden">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-muted">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                  </div>
                  Location Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={locationPerformance.filter(l => l.income > 0 || l.expenses > 0)} 
                      layout="vertical"
                      margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
                      <XAxis 
                        type="number" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} 
                        tickFormatter={(v) => v >= 1000 ? `${formatCurrency(v / 1000, { cents: false })}k` : formatCurrency(v, { cents: false })}
                      />
                      <YAxis 
                        type="category" 
                        dataKey="name" 
                        width={100} 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number, name: string) => [formatCurrency(value), name === 'income' ? 'Income' : 'Expenses']}
                        labelFormatter={(label) => {
                          const loc = locationPerformance.find(l => l.name === label);
                          return loc?.fullName || label;
                        }}
                      />
                      <Bar dataKey="income" fill="hsl(142, 76%, 36%)" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="expenses" fill="hsl(0, 84%, 60%)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Entry History */}
          <Card className="glass-card overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-lg flex items-center gap-2 flex-wrap">
                Entry history
                <div className="ml-auto flex items-center gap-3">
                  <ListSizeSelector
                    storageKey="revenue-entries-list-size"
                    value={entriesListSize}
                    onChange={(size) => { setEntriesListSize(size); setEntriesPage(1); }}
                    totalCount={filteredEntries.length}
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {filteredEntries.length === 0 ? (
                entries.length === 0 ? (
                  <EmptyState
                    icon={DollarSign}
                    title="No entries recorded yet"
                    description="Log your first collection or expense to start tracking revenue."
                    action={<Button size="sm" onClick={() => onLogOpenChange?.(true)}>Log entry</Button>}
                  />
                ) : (
                  <EmptyState
                    icon={DollarSign}
                    title={filterPeriod !== "all" ? "No entries in this period" : "No entries match these filters"}
                    description={filterPeriod !== "all" ? "Older entries are still available." : "Try a different location or entry type."}
                    action={filterPeriod !== "all" ? (
                      <Button size="sm" onClick={() => { setFilterPeriod("all"); setEntriesPage(1); }}>Show all time</Button>
                    ) : undefined}
                    onClear={filterPeriod !== "all" ? undefined : () => {
                      setFilterPeriod("past30days");
                      setFilterLocation("all");
                      setFilterType("all");
                      setEntriesPage(1);
                    }}
                  />
                )
              ) : (
                <>
                {isMobile ? (
                  <div className="-mx-6 divide-y divide-border border-y">
                    {(() => {
                        if (entriesListSize === "all") return filteredEntries;
                        const start = (entriesPage - 1) * entriesListSize;
                        return filteredEntries.slice(start, start + entriesListSize);
                      })().map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleOpenEditDialog(entry)}
                        className="w-full flex items-center gap-3 px-4 py-3 min-h-[56px] text-left active:bg-muted/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-medium truncate">{entry.locationId ? getLocationName(entry.locationId) : "Business"}</p>
                          <p className="text-[13px] text-muted-foreground truncate">
                            {[entry.category, entry.notes].filter(Boolean).join(" · ") || (entry.type === "income" ? "Income" : "Expense")} · {format(entry.date, "MMM d")}
                          </p>
                        </div>
                        <span className={cn("tabular-nums text-[15px] font-semibold shrink-0", entry.type === "income" ? "text-success" : "text-destructive")}>
                          {formatCurrency(entry.type === "expense" ? -entry.amount : entry.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                <div className="rounded-xl border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">Date</TableHead>
                        <TableHead className="font-semibold">Type</TableHead>
                        <TableHead className="font-semibold">Location</TableHead>
                        <TableHead className="text-right font-semibold">Amount</TableHead>
                        <TableHead className="font-semibold">Details</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(() => {
                        if (entriesListSize === "all") return filteredEntries;
                        const start = (entriesPage - 1) * entriesListSize;
                        return filteredEntries.slice(start, start + entriesListSize);
                      })().map((entry) => (
                        <TableRow key={entry.id} className="group cursor-pointer" onClick={() => handleOpenEditDialog(entry)}>
                          <TableCell className="text-muted-foreground">{format(entry.date, "MMM d, yyyy")}</TableCell>
                          <TableCell>
                            <Badge variant={entry.type === "income" ? "default" : "destructive"} className="gap-1">
                              {entry.type === "income" ? <ArrowUpCircle className="h-3 w-3" /> : <ArrowDownCircle className="h-3 w-3" />}
                              {entry.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {entry.locationId ? (
                              <>
                                {getLocationName(entry.locationId)}
                                {entry.machineType && (
                                  <span className="text-xs text-muted-foreground ml-1">
                                    ({getMachineLabel(entry.machineType)})
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <Building2 className="h-3 w-3" />
                                Business
                              </span>
                            )}
                          </TableCell>
                          <TableCell className={cn(
                            "text-right font-bold",
                            entry.type === "income" ? "text-success" : "text-destructive"
                          )}>
                            {formatCurrency(entry.type === "expense" ? -entry.amount : entry.amount)}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm max-w-[200px]">
                            <div className="flex items-center gap-2">
                              {entry.category ? <Badge variant="outline">{entry.category}</Badge> : null}
                              {entry.receiptUrl && (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleViewReceipt(entry.id, entry.receiptUrl!); }}
                                  disabled={loadingReceiptId === entry.id}
                                  className="text-primary hover:text-primary/80 disabled:opacity-50"
                                  title="View receipt"
                                >
                                  {loadingReceiptId === entry.id ? (
                                    <span className="animate-spin inline-block h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                                  ) : (
                                    <Paperclip className="h-4 w-4" />
                                  )}
                                </button>
                              )}
                              <span className="truncate">{entry.notes || "—"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                                onClick={() => handleOpenEditDialog(entry)}
                                title="Edit entry"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>

                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                )}
                  {entriesListSize !== "all" && filteredEntries.length > (entriesListSize as number) && (
                    <PaginationControls
                      currentPage={entriesPage}
                      totalPages={Math.max(1, Math.ceil(filteredEntries.length / (entriesListSize as number)))}
                      onPageChange={setEntriesPage}
                      startIndex={(entriesPage - 1) * (entriesListSize as number)}
                      endIndex={Math.min(entriesPage * (entriesListSize as number), filteredEntries.length)}
                      totalItems={filteredEntries.length}
                    />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Receipt Modal */}
      <ReceiptModal
        open={!!selectedReceiptModal}
        onOpenChange={(open) => !open && setSelectedReceiptModal(null)}
        receiptPath={selectedReceiptModal?.path || null}
        entryId={selectedReceiptModal?.entryId || ""}
        entryDetails={selectedReceiptModal?.details}
      />
      
      {/* Edit Entry Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) setEditingEntry(null);
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingEntry?.type === "income" ? (
                <>
                  <ArrowUpCircle className="h-5 w-5 text-success" />
                  Edit Income Entry
                </>
              ) : (
                <>
                  <ArrowDownCircle className="h-5 w-5 text-destructive" />
                  Edit Expense Entry
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Date Picker */}
            <div className="space-y-2">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(editDate, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={editDate}
                    onSelect={(date) => date && setEditDate(date)}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            {/* Amount */}
            <div className="space-y-2">
              <Label>Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="pl-7"
                  placeholder="0.00"
                />
              </div>
            </div>
            
            {/* Location */}
            <div className="space-y-2">
              <Label>Location</Label>
              <Select 
                value={editLocation} 
                onValueChange={setEditLocation}
                disabled={editingEntry?.type === "income"}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent className="bg-background">
                  {editingEntry?.type === "expense" && (
                    <SelectItem value="business-expense">
                      <span className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        Business Expense
                      </span>
                    </SelectItem>
                  )}
                  {activeLocations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingEntry?.type === "income" && (
                <p className="text-xs text-muted-foreground">Location cannot be changed for income entries</p>
              )}
            </div>
            
            {/* Machine Type - only for income */}
            {editingEntry?.type === "income" && (
              <div className="space-y-2">
                <Label>Machine Type</Label>
                <Select value={editMachineType} onValueChange={setEditMachineType}>
                  <SelectTrigger>
                    <SelectValue placeholder="All machines" />
                  </SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="all">All Machines</SelectItem>
                    {machineTypeOptions.map((machine) => (
                      <SelectItem key={machine.value} value={machine.value}>
                        {machine.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Category - only for expenses */}
            {editingEntry?.type === "expense" && (
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={editCategory} onValueChange={setEditCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-background">
                    {(editLocation === "business-expense" ? BUSINESS_EXPENSE_CATEGORIES : LOCATION_EXPENSE_CATEGORIES).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Notes */}
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add notes..."
                className="resize-none"
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="ghost" className="text-destructive hover:text-destructive sm:mr-auto" onClick={() => setDeleteConfirmOpen(true)} disabled={isEditSaving}>
              <Trash2 className="h-4 w-4 mr-2" />Delete
            </Button>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isEditSaving}>
              Cancel
            </Button>
            <Button onClick={handleEditEntry} disabled={isEditSaving}>
              {isEditSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>This removes it from your revenue history. You can't undo this.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const id = editingEntry?.id;
                setDeleteConfirmOpen(false);
                setIsEditDialogOpen(false);
                if (id) handleDeleteEntry(id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
