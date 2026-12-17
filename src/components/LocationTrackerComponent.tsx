import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useRevenueEntries } from "@/hooks/useRevenueEntriesDB";
import { getOwedCommissionRows } from "@/components/commissions/commissionOwed";
import { MoreHorizontal, ChevronRight } from "lucide-react";
import { fetchLowBulkLocationIds } from "@/hooks/useBulkRacks";
import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MapPin,
  Plus,
  Trash2,
  Edit,
  Building2,
  Phone,
  User,
  Gamepad2,
  Search,
  Eye,
  Calendar,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { deleteWithUndo } from "@/lib/undoToast";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { EmptyState } from "@/components/shared/EmptyState";
import { SkeletonGrid, SkeletonList } from "@/components/shared/SkeletonGrid";
import { cn, formatCurrency } from "@/lib/utils";
import { useLocations, Location, MachineType } from "@/hooks/useLocationsDB";
import { StatCard } from "@/components/shared/StatCard";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { useMachineTypesDB } from "@/hooks/useMachineTypesDB";
import { LocationDetailDialog } from "./LocationDetailDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListSizeSelector, useListSize, ListSize } from "@/components/shared/ListSizeSelector";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { HelpTooltip } from "@/components/shared/HelpTooltip";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, startOfMonth } from "date-fns";
import { useSearchParams } from "@/lib/router-compat";

const RESTOCK_FREQUENCY_OPTIONS = [
  { value: "none", label: "No Schedule", days: null },
  { value: "7", label: "Weekly", days: 7 },
  { value: "14", label: "Every 2 Weeks", days: 14 },
  { value: "21", label: "Every 3 Weeks", days: 21 },
  { value: "30", label: "Monthly", days: 30 },
];

const DAY_OF_WEEK_OPTIONS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const emptyFormData = {
  name: "",
  address: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  machineCount: 1,
  machines: [] as MachineType[],
  commissionRate: 0,
  notes: "",
  isActive: true,
  collectionFrequencyDays: undefined as number | undefined,
  restockDayOfWeek: undefined as number | undefined,
  geofenceRadiusM: 150 as number,
};

export function LocationTrackerComponent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    locations,
    activeLocations,
    isLoaded,
    addLocation,
    updateLocation,
    deleteLocation,
  } = useLocations();
  const { machineTypeOptions } = useMachineTypesDB();
  const { canAddLocation, isPro } = useFeatureAccess();
  const { settings: appSettings } = useAppSettings();
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [formData, setFormData] = useState({ ...emptyFormData, commissionRate: appSettings.defaultCommissionRate });
  const [viewLocation, setViewLocation] = useState<Location | null>(null);
  const [confirmDeleteLocation, setConfirmDeleteLocation] = useState<Location | null>(null);
  const isMobile = useIsMobile();
  const { entries: revenueEntries } = useRevenueEntries();
  const [locationsListSize, setLocationsListSize] = useListSize("locations-list-size", 20);
  const [locationsPage, setLocationsPage] = useState(1);

  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    setEditingLocation(null);
    setFormData({ ...emptyFormData, commissionRate: appSettings.defaultCommissionRate });
    setShowAddDialog(true);
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, appSettings.defaultCommissionRate]);

  // Sync viewLocation with locations array to reflect updates after deletion/modification
  useEffect(() => {
    if (viewLocation) {
      const updated = locations.find(l => l.id === viewLocation.id);
      if (updated) {
        setViewLocation(updated);
      } else {
        // Location was deleted
        setViewLocation(null);
      }
    }
  }, [locations]);

  const [pendingDeleteLocationIds, setPendingDeleteLocationIds] = useState<string[]>([]);
  const [lowBulkOnly, setLowBulkOnly] = useState(false);
  const [lowBulkIds, setLowBulkIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (lowBulkOnly) fetchLowBulkLocationIds().then(setLowBulkIds);
  }, [lowBulkOnly]);

  const filteredLocations = locations.filter(
    (loc) =>
      !pendingDeleteLocationIds.includes(loc.id) &&
      (!lowBulkOnly || lowBulkIds.has(loc.id)) &&
      (loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter a location name.",
        variant: "destructive",
      });
      return;
    }

    if (!editingLocation && !canAddLocation(locations.length)) {
      toast({
        title: "Location Limit Reached",
        description: "Start your trial to add locations.",
        variant: "destructive",
      });
      return;
    }

    if (editingLocation) {
      await updateLocation(editingLocation.id, formData);
      toast({
        title: "Location Updated",
        description: `${formData.name} has been updated.`,
      });
      setEditingLocation(null);
    } else {
      await addLocation(formData);
      toast({
        title: "Location Added",
        description: `${formData.name} has been added.`,
      });
    }

    setFormData({ ...emptyFormData, commissionRate: appSettings.defaultCommissionRate });
    setShowAddDialog(false);
  };

  const handleEdit = (location: Location) => {
    setEditingLocation(location);
    setFormData({
      name: location.name,
      address: location.address,
      contactPerson: location.contactPerson,
      contactPhone: location.contactPhone,
      contactEmail: location.contactEmail,
      machineCount: location.machineCount,
      machines: location.machines || [],
      commissionRate: location.commissionRate,
      notes: location.notes,
      isActive: location.isActive,
      collectionFrequencyDays: location.collectionFrequencyDays,
      restockDayOfWeek: location.restockDayOfWeek,
      geofenceRadiusM: location.geofenceRadiusM ?? 150,
    });
    setShowAddDialog(true);
  };

  const handleAddMachineType = () => {
    const newMachines = [...formData.machines, { type: machineTypeOptions[0]?.value || "claw", label: machineTypeOptions[0]?.label || "Claw Machine", count: 1, customLabel: "", winProbability: undefined, commissionRate: formData.commissionRate || undefined, installedAt: format(new Date(), "yyyy-MM-dd") }];
    const newTotal = newMachines.reduce((sum, m) => sum + m.count, 0);
    setFormData((prev) => ({
      ...prev,
      machines: newMachines,
      machineCount: newTotal,
    }));
  };

  const handleRemoveMachineType = (index: number) => {
    const newMachines = formData.machines.filter((_, i) => i !== index);
    const newTotal = newMachines.reduce((sum, m) => sum + m.count, 0);
    setFormData((prev) => ({
      ...prev,
      machines: newMachines,
      machineCount: Math.max(newTotal, 0),
    }));
  };

  const handleMachineTypeChange = (index: number, field: keyof MachineType, value: string | number) => {
    const newMachines = formData.machines.map((m, i) => {
      if (i !== index) return m;
      if (field === "type") {
        const option = machineTypeOptions.find((o) => o.value === value);
        const defaultLabel = option?.label || "Other";
        // Only update label if no custom label exists
        return { 
          ...m, 
          type: value as MachineType["type"], 
          label: m.customLabel || defaultLabel,
          customLabel: m.customLabel || ""
        };
      }
      if (field === "customLabel") {
        const option = machineTypeOptions.find((o) => o.value === m.type);
        const defaultLabel = option?.label || "Other";
        const customLabel = String(value).trim();
        return { 
          ...m, 
          customLabel,
          label: customLabel || defaultLabel
        };
      }
      if (field === "winProbability") {
        return { ...m, winProbability: value ? Number(value) : undefined };
      }
      if (field === "commissionRate") {
        return { ...m, commissionRate: value ? Number(value) : undefined };
      }
      return { ...m, [field]: value };
    });
    const newTotal = newMachines.reduce((sum, m) => sum + m.count, 0);
    setFormData((prev) => ({
      ...prev,
      machines: newMachines,
      machineCount: newTotal,
    }));
  };

  // Calculate total machine count from machine types
  const totalMachinesFromTypes = formData.machines.reduce((sum, m) => sum + m.count, 0);

  const handleDelete = (location: Location) => {
    setPendingDeleteLocationIds((prev) => [...prev, location.id]);
    deleteWithUndo({
      message: `${location.name} deleted`,
      onCommit: async () => {
        await deleteLocation(location.id);
        setPendingDeleteLocationIds((prev) => prev.filter((p) => p !== location.id));
      },
      onUndo: () =>
        setPendingDeleteLocationIds((prev) => prev.filter((p) => p !== location.id)),
    });
  };

  const handleDialogClose = () => {
    setShowAddDialog(false);
    setEditingLocation(null);
    setFormData({ ...emptyFormData, commissionRate: appSettings.defaultCommissionRate });
  };

  const totalMachines = locations.reduce((sum, loc) => sum + loc.machineCount, 0);
  const owedByLocation = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of getOwedCommissionRows(locations)) m.set(r.locationId, (m.get(r.locationId) || 0) + r.summary.commissionAmount);
    return m;
  }, [locations]);
  const incomeThisMonth = useMemo(() => {
    const m = new Map<string, number>();
    const start = startOfMonth(new Date());
    for (const e of revenueEntries) {
      if (e.type === "income" && e.locationId && e.date >= start) m.set(e.locationId, (m.get(e.locationId) || 0) + e.amount);
    }
    return m;
  }, [revenueEntries]);

  if (!isLoaded) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={3} columns={3} />
        <SkeletonGrid count={6} columns={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <p className="text-[13px] text-muted-foreground tabular-nums -mt-2">
        {locations.length} location{locations.length === 1 ? "" : "s"} · {totalMachines} machine{totalMachines === 1 ? "" : "s"}
      </p>

      {/* Locations Table Card */}
      <Card className="glass-card overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border gap-4 flex-wrap">
          <CardTitle>All locations</CardTitle>
          <Dialog open={showAddDialog} onOpenChange={(open) => !open && handleDialogClose()}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="hidden" aria-hidden="true" tabIndex={-1} onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  {editingLocation ? "Edit location" : "Add location"}
                </DialogTitle>
                <DialogDescription>
                  {editingLocation
                    ? "Update the location details below."
                    : "Fill in the details for your new claw machine location."}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Basic Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">
                        Location Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="name"
                        placeholder="e.g., Joe's Pizza"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        placeholder="e.g., 123 Main St, City, State"
                        value={formData.address}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, address: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="contactPerson">Contact Person</Label>
                      <Input
                        id="contactPerson"
                        placeholder="e.g., John Smith"
                        value={formData.contactPerson}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactPerson: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactPhone">Phone</Label>
                      <Input
                        id="contactPhone"
                        placeholder="e.g., (555) 123-4567"
                        value={formData.contactPhone}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactPhone: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactEmail">Email</Label>
                      <Input
                        id="contactEmail"
                        type="email"
                        placeholder="e.g., john@example.com"
                        value={formData.contactEmail}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactEmail: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Machine & Commission Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Gamepad2 className="h-4 w-4" />
                    Machine & commission details
                  </h3>
                  
                  {/* Machine Types */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Machine Types</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddMachineType}
                        className="h-8"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Type
                      </Button>
                    </div>
                    
                    {formData.machines.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic py-2">
                        No machine types added. Click "Add Type" to specify machines.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {formData.machines.map((machine, index) => (
                          <div
                            key={index}
                            className="flex flex-col gap-2 p-3 rounded-lg bg-muted/30 border border-border/50"
                          >
                            <div className="flex items-center gap-2">
                              <Select
                                value={machine.type}
                                onValueChange={(value) =>
                                  handleMachineTypeChange(index, "type", value)
                                }
                              >
                                <SelectTrigger className="flex-1 bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-background z-50">
                                  {machineTypeOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <NumberInput
                                min="1"
                                value={machine.count}
                                onChange={(e) =>
                                  handleMachineTypeChange(
                                    index,
                                    "count",
                                    parseInt(e.target.value) || 1
                                  )
                                }
                                className="w-20 bg-background"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveMachineType(index)}
                                className="h-8 w-8 text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <Input
                              placeholder="Custom name (optional, e.g., Mini Claw)"
                              value={machine.customLabel || ""}
                              onChange={(e) =>
                                handleMachineTypeChange(index, "customLabel", e.target.value)
                              }
                              className="bg-background text-sm"
                            />
                            <Input
                              placeholder="Nayax machine ID (optional, for card reader sync)"
                              value={machine.nayaxId || ""}
                              onChange={(e) =>
                                handleMachineTypeChange(index, "nayaxId", e.target.value)
                              }
                              className="bg-background text-sm"
                            />
                            <div className="flex items-center gap-2">
                              <Label className="text-xs text-muted-foreground whitespace-nowrap">Win Probability:</Label>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-muted-foreground">1 in</span>
                                <NumberInput
                                  min="1"
                                  placeholder="15"
                                  value={machine.winProbability || ""}
                                  onChange={(e) =>
                                    handleMachineTypeChange(
                                      index,
                                      "winProbability",
                                      parseInt(e.target.value) || 0
                                    )
                                  }
                                  className="w-20 h-8 bg-background text-sm"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <Label className="text-xs text-muted-foreground whitespace-nowrap">Commission %:</Label>
                                <NumberInput
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  placeholder={formData.commissionRate ? String(formData.commissionRate) : "25"}
                                  value={machine.commissionRate ?? ""}
                                  onChange={(e) =>
                                    handleMachineTypeChange(
                                      index,
                                      "commissionRate",
                                      e.target.value
                                    )
                                  }
                                  className="w-20 h-8 bg-background text-sm"
                                />
                              </div>
                              <div className="flex items-center gap-2 ml-auto">

                                <Label className="text-xs text-muted-foreground whitespace-nowrap">Installed:</Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className={cn(
                                        "h-8 justify-start text-left font-normal text-xs bg-background",
                                        !machine.installedAt && "text-muted-foreground"
                                      )}
                                    >
                                      <Calendar className="mr-1 h-3 w-3" />
                                      {machine.installedAt
                                        ? format(new Date(machine.installedAt + "T00:00:00"), "MMM d, yyyy")
                                        : "Set date"}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0 z-[100] bg-background" align="start">
                                    <CalendarPicker
                                      mode="single"
                                      selected={machine.installedAt ? new Date(machine.installedAt + "T00:00:00") : undefined}
                                      onSelect={(date) =>
                                        handleMachineTypeChange(
                                          index,
                                          "installedAt",
                                          date ? format(date, "yyyy-MM-dd") : ""
                                        )
                                      }
                                      initialFocus
                                      className={cn("p-3 pointer-events-auto")}
                                    />
                                  </PopoverContent>
                                </Popover>
                              </div>
                            </div>
                          </div>
                        ))}
                        <p className="text-xs text-muted-foreground">
                          Total from types: {totalMachinesFromTypes} machines
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="machineCount">Total Machine Count</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="machineCount"
                          type="number"
                          min="0"
                          value={formData.machineCount}
                          readOnly
                          className="bg-muted/50"
                        />
                        <Badge variant="secondary" className="whitespace-nowrap">
                          Auto-calculated
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Automatically calculated from machine types above
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="commissionRate" className="flex items-center gap-1.5">
                        Commission Rate (%)
                        <HelpTooltip content="Share of gross revenue paid to this location owner. A 25% rate on $400 collected means $100 commission." />
                      </Label>
                      <NumberInput
                        id="commissionRate"
                        min="0"
                        max="100"
                        step="0.1"
                        placeholder="e.g., 25"
                        value={formData.commissionRate || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            commissionRate: parseFloat(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="geofenceRadius" className="flex items-center gap-1.5">
                        Arrival Radius (meters)
                        <HelpTooltip content="How close you must be for the app to detect that you've arrived at this location. Coordinates are looked up automatically from the address." />
                      </Label>
                      <NumberInput
                        id="geofenceRadius"
                        min="50"
                        max="2000"
                        step="10"
                        placeholder="150"
                        value={formData.geofenceRadiusM || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            geofenceRadiusM: parseInt(e.target.value) || 150,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Restock Schedule */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Restock Schedule
                  </h3>
                  <p className="text-xs text-muted-foreground -mt-2">
                    Set a schedule if this location is NOT part of a route. Locations on routes are restocked when the route runs.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="collectionFrequency">Restock Frequency</Label>
                      <Select
                        value={formData.collectionFrequencyDays ? String(formData.collectionFrequencyDays) : "none"}
                        onValueChange={(v) =>
                          setFormData((prev) => ({
                            ...prev,
                            collectionFrequencyDays: v === "none" ? undefined : parseInt(v),
                            restockDayOfWeek: v === "none" ? undefined : prev.restockDayOfWeek,
                          }))
                        }
                      >
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          {RESTOCK_FREQUENCY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {formData.collectionFrequencyDays && (
                      <div className="space-y-2">
                        <Label htmlFor="restockDay">Preferred Day</Label>
                        <Select
                          value={formData.restockDayOfWeek !== undefined ? String(formData.restockDayOfWeek) : "none"}
                          onValueChange={(v) =>
                            setFormData((prev) => ({
                              ...prev,
                              restockDayOfWeek: v === "none" ? undefined : parseInt(v),
                            }))
                          }
                        >
                          <SelectTrigger className="bg-background">
                            <SelectValue placeholder="Any day" />
                          </SelectTrigger>
                          <SelectContent className="bg-background z-50">
                            <SelectItem value="none">Any day</SelectItem>
                            {DAY_OF_WEEK_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={String(opt.value)}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Get reminders when this location needs restocking
                  </p>
                </div>

                {/* Notes & Status */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any additional notes about this location..."
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      className="min-h-[80px]"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50">
                    <div>
                      <Label htmlFor="isActive" className="font-medium">
                        Active Location
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Inactive locations won't appear in other tools
                      </p>
                    </div>
                    <Switch
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({ ...prev, isActive: checked }))
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button onClick={handleSubmit} className="flex-1 premium-button">
                    {editingLocation ? "Update location" : "Add location"}
                  </Button>
                  <Button variant="outline" onClick={handleDialogClose}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="p-6">
          {/* Search and List Size */}
          {locations.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="relative max-w-md flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search locations..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setLocationsPage(1); }}
                  className="pl-9 h-10 bg-background/50"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant={lowBulkOnly ? "default" : "outline"}
                onClick={() => { setLowBulkOnly((v) => !v); setLocationsPage(1); }}
                aria-pressed={lowBulkOnly}
              >
                Low bulk
              </Button>
              <ListSizeSelector
                storageKey="locations-list-size"
                value={locationsListSize}
                onChange={(size) => { setLocationsListSize(size); setLocationsPage(1); }}
                totalCount={filteredLocations.length}
              />
            </div>
          )}

          {/* Table or Empty State */}
          {locations.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No locations yet"
              description="Add your first location to start tracking machines and collections."
              action={<Button size="sm" onClick={() => setShowAddDialog(true)}><Plus className="h-4 w-4 mr-1.5" />Add location</Button>}
            />
          ) : filteredLocations.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No locations match your search"
              description="Try a different name, address, or contact."
              onClear={() => { setSearchQuery(""); setLocationsPage(1); }}
              clearLabel="Clear search"
            />
          ) : (
            <>
            {isMobile ? (
              <div className="-mx-6 divide-y divide-border border-y">
                {(() => {
                    if (locationsListSize === "all") return filteredLocations;
                    const start = (locationsPage - 1) * locationsListSize;
                    return filteredLocations.slice(start, start + locationsListSize);
                  })().map((location) => {
                  const owed = owedByLocation.get(location.id) || 0;
                  const income = incomeThisMonth.get(location.id) || 0;
                  return (
                    <button
                      key={location.id}
                      type="button"
                      onClick={() => setViewLocation(location)}
                      className="w-full flex items-center gap-3 px-4 py-3 min-h-[64px] text-left active:bg-muted/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-medium truncate">{location.name}</p>
                        {location.address && <p className="text-[13px] text-muted-foreground truncate">{location.address}</p>}
                        <p className="text-[12px] text-muted-foreground tabular-nums">
                          {location.machineCount} machine{location.machineCount === 1 ? "" : "s"}
                          {location.commissionRate > 0 ? ` · ${location.commissionRate}%` : ""}
                          {!location.isActive ? " · Inactive" : ""}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-[15px] font-semibold tabular-nums">{formatCurrency(income, { cents: false })}</span>
                        {owed > 0 && (
                          <Badge variant="outline" className="border-warning/40 text-warning text-[11px] px-1.5 py-0 tabular-nums">
                            Owed {formatCurrency(owed)}
                          </Badge>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                    </button>
                  );
                })}
              </div>
            ) : (
            <div className="rounded-xl border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="font-semibold">Location</TableHead>
                    <TableHead className="font-semibold hidden md:table-cell">Contact</TableHead>
                    <TableHead className="text-center font-semibold hidden sm:table-cell">Machines</TableHead>
                    <TableHead className="text-center font-semibold hidden sm:table-cell">Commission</TableHead>
                    <TableHead className="text-center font-semibold hidden lg:table-cell">Status</TableHead>
                    <TableHead className="text-right font-semibold w-[56px] sm:w-[120px]"><span className="sr-only sm:not-sr-only">
                      Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    if (locationsListSize === "all") return filteredLocations;
                    const start = (locationsPage - 1) * locationsListSize;
                    return filteredLocations.slice(start, start + locationsListSize);
                  })().map((location) => (
                    <TableRow key={location.id} className="group transition-colors cursor-pointer" onClick={() => setViewLocation(location)}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{location.name}</p>
                          {location.address && (
                            <p className="text-sm text-muted-foreground">
                              {location.address}
                            </p>
                          )}
                          <p className="sm:hidden mt-1 text-xs text-muted-foreground tabular-nums">
                            {location.machineCount} machine{location.machineCount === 1 ? "" : "s"}
                            {location.commissionRate > 0 ? ` · ${location.commissionRate}%` : ""}
                            {location.contactPerson ? ` · ${location.contactPerson}` : ""}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="space-y-1">
                          {location.contactPerson && (
                            <p className="text-sm flex items-center gap-1">
                              <User className="h-3 w-3 text-muted-foreground" />
                              {location.contactPerson}
                            </p>
                          )}
                          {location.contactPhone && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {location.contactPhone}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-medium tabular-nums hidden sm:table-cell">
                        {location.machineCount}
                      </TableCell>
                      <TableCell className="text-center hidden sm:table-cell">
                        {location.commissionRate > 0 ? (
                          <Badge variant="secondary">{location.commissionRate}%</Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center hidden lg:table-cell">
                        <Badge
                          variant={location.isActive ? "default" : "secondary"}
                          className={cn(
                            location.isActive
                              ? "bg-primary/20 text-primary hover:bg-primary/30"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {location.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`Actions for ${location.name}`} onClick={(e) => e.stopPropagation()}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem onClick={() => setViewLocation(location)}><Eye className="h-4 w-4 mr-2" />Open</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(location)}><Edit className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setConfirmDeleteLocation(location)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
              {locationsListSize !== "all" && filteredLocations.length > (locationsListSize as number) && (
                <PaginationControls
                  currentPage={locationsPage}
                  totalPages={Math.max(1, Math.ceil(filteredLocations.length / (locationsListSize as number)))}
                  onPageChange={setLocationsPage}
                  startIndex={(locationsPage - 1) * (locationsListSize as number)}
                  endIndex={Math.min(locationsPage * (locationsListSize as number), filteredLocations.length)}
                  totalItems={filteredLocations.length}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* View Location Dialog with Tabs */}
      <LocationDetailDialog
        location={viewLocation}
        open={!!viewLocation}
        onOpenChange={(open) => !open && setViewLocation(null)}
        onEdit={(loc) => { setViewLocation(null); handleEdit(loc); }}
        onDelete={(loc) => { setViewLocation(null); handleDelete(loc); }}
      />

      <AlertDialog open={!!confirmDeleteLocation} onOpenChange={(o) => !o && setConfirmDeleteLocation(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmDeleteLocation?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Its machines and history are removed. You'll have a few seconds to undo.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { const loc = confirmDeleteLocation; setConfirmDeleteLocation(null); if (loc) handleDelete(loc); }}
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
