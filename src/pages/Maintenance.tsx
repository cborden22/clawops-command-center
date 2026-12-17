import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { sortByPriorityThenAge } from "@/lib/maintenanceSort";
import { useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  AlertTriangle,
  Wrench,
  CheckCircle2,
  Clock,
  User,
  Phone,
  Trash2,
  MapPin,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Plus,
} from "lucide-react";
import { AddMaintenanceReportDialog } from "@/components/maintenance/AddMaintenanceReportDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useMaintenanceReports, MaintenanceReport } from "@/hooks/useMaintenanceReports";
import { toast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/shared/EmptyState";
import { useSyncedTab } from "@/hooks/useSyncedTab";
import { StatCard } from "@/components/shared/StatCard";

const ISSUE_TYPE_LABELS: Record<string, string> = {
  not_working: "Not working",
  stuck_prize: "Stuck prize",
  coin_jam: "Coin jam",
  display_issue: "Display issue",
  other: "Other",
};

const SEVERITY_CONFIG: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-muted/10 text-muted-foreground border-muted/20" },
  medium: { label: "Medium", className: "bg-warning/10 text-warning border-warning/20" },
  high: { label: "High", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  open: { label: "Open", icon: AlertTriangle, className: "text-warning" },
  in_progress: { label: "In progress", icon: Wrench, className: "text-info" },
  resolved: { label: "Resolved", icon: CheckCircle2, className: "text-success" },
};

interface ReportCardProps {
  report: MaintenanceReport;
  onStatusChange: (report: MaintenanceReport, newStatus: string) => void;
  onResolutionNotesChange: (report: MaintenanceReport, notes: string) => void;
  onDelete: (report: MaintenanceReport) => void;
}

function ReportCard({ report, onStatusChange, onResolutionNotesChange, onDelete }: ReportCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState(report.resolution_notes || "");
  const [isSaving, setIsSaving] = useState(false);

  const StatusIcon = STATUS_CONFIG[report.status]?.icon || AlertTriangle;
  const severityConfig = SEVERITY_CONFIG[report.severity] || SEVERITY_CONFIG["medium"];

  const handleSaveNotes = async () => {
    setIsSaving(true);
    await onResolutionNotesChange(report, resolutionNotes);
    setIsSaving(false);
  };

  return (
    <Card className="glass-card">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className={cn(
              "p-2 rounded-lg shrink-0",
              report.status === "open" && "bg-warning/10",
              report.status === "in_progress" && "bg-info/10",
              report.status === "resolved" && "bg-success/10"
            )}>
              <StatusIcon className={cn("h-5 w-5", STATUS_CONFIG[report.status]?.className)} />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-base font-semibold">
                {report.machine_label || report.machine_type}
              </CardTitle>
              <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
                <MapPin className="h-3 w-3" />
                {report.location_name}
              </div>
            </div>
          </div>
          <Badge variant="outline" className={cn("shrink-0", severityConfig?.className)}>
            {severityConfig?.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Issue Details */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {ISSUE_TYPE_LABELS[report.issue_type] || report.issue_type}
            </Badge>
          </div>
          <p className="text-sm">{report.description}</p>
        </div>

        {/* Reporter Info & Timestamps */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Reported: {format(new Date(report.created_at), "MMM d, yyyy h:mm a")}
          </span>
          {report.resolved_at && (
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Resolved: {format(new Date(report.resolved_at), "MMM d, yyyy h:mm a")}
            </span>
          )}
        </div>

        {(report.reporter_name || report.reporter_contact) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {report.reporter_name && (
              <span className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-muted-foreground" />
                {report.reporter_name}
              </span>
            )}
            {report.reporter_contact && (
              <span className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {report.reporter_contact}
              </span>
            )}
          </div>
        )}

        {/* Expandable Resolution Notes */}
        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between text-muted-foreground hover:text-foreground"
            onClick={() => setExpanded(!expanded)}
          >
            <span className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Resolution Notes
            </span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>

          {expanded && (
            <div className="space-y-2 pl-2">
              <Textarea
                placeholder="Add notes about how this issue was resolved..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={3}
              />
              <Button
                size="sm"
                onClick={handleSaveNotes}
                disabled={isSaving || resolutionNotes === (report.resolution_notes || "")}
              >
                {isSaving ? "Saving..." : "Save notes"}
              </Button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Status: ${STATUS_CONFIG[report.status]?.label}. Change status`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 min-h-[36px] text-[13px] font-medium",
                  report.status === "open" && "border-warning/30 bg-warning/10 text-warning",
                  report.status === "in_progress" && "border-info/30 bg-info/10 text-info",
                  report.status === "resolved" && "border-success/30 bg-success/10 text-success",
                )}
              >
                {STATUS_CONFIG[report.status]?.label}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {(["open", "in_progress", "resolved"] as const).map((st) => (
                <DropdownMenuItem key={st} onClick={() => st !== report.status && onStatusChange(report, st)}>
                  {STATUS_CONFIG[st]?.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete report</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this maintenance report? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => onDelete(report)}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Maintenance() {
  const {
    openReports,
    inProgressReports,
    resolvedReports,
    isLoaded,
    error,
    updateReport,
    deleteReport,
    refetch,
  } = useMaintenanceReports();

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [activeTab, setActiveTab] = useSyncedTab("open", ["open", "in_progress", "resolved"]);

  const handleStatusChange = async (report: MaintenanceReport, newStatus: string) => {
    const updates: Partial<MaintenanceReport> = { status: newStatus };
    if (newStatus === "resolved" && !report.resolved_at) {
      updates.resolved_at = new Date().toISOString();
    }
    if (newStatus !== "resolved") {
      updates.resolved_at = null;
    }

    const success = await updateReport(report.id, updates);
    if (success) {
      toast({
        title: "Status Updated",
        description: `Report marked as ${STATUS_CONFIG[newStatus]?.label || newStatus}`,
      });
    } else {
      toast({
        title: "Update Failed",
        description: "Could not update the report status.",
        variant: "destructive",
      });
    }
  };

  const handleResolutionNotesChange = async (report: MaintenanceReport, notes: string) => {
    const success = await updateReport(report.id, { resolution_notes: notes });
    if (success) {
      toast({
        title: "Notes Saved",
        description: "Resolution notes have been updated.",
      });
    } else {
      toast({
        title: "Save Failed",
        description: "Could not save resolution notes.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (report: MaintenanceReport) => {
    const success = await deleteReport(report.id);
    if (success) {
      toast({
        title: "Report deleted",
        description: "The maintenance report has been removed.",
      });
    } else {
      toast({
        title: "Delete failed",
        description: "Could not delete the report.",
        variant: "destructive",
      });
    }
  };

  if (!isLoaded) {
    return (
      <div className="space-y-6">
        <PageHeader title="Maintenance" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
        </div>
        <Skeleton className="h-10 w-full rounded-lg" />
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 pb-24 md:pb-6">
        <PageHeader title="Maintenance" />
        <Card className="glass-card border-destructive/30">
          <CardContent className="py-12 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto mb-3 text-destructive" />
            <p className="font-medium text-destructive">Couldn't load reports</p>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={refetch} variant="outline">
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalOpen = openReports.length;
  const totalInProgress = inProgressReports.length;
  const totalResolved = resolvedReports.length;

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      <PageHeader
        title="Maintenance"
        className="flex-row items-center justify-between"
        actions={
          <Button onClick={() => setShowAddDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Report issue
          </Button>
        }
      />

      {/* Add Report Dialog */}
      <AddMaintenanceReportDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSuccess={refetch}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Open" value={totalOpen} icon={AlertTriangle} />
        <StatCard label="In progress" value={totalInProgress} icon={Wrench} />
        <StatCard label="Resolved" value={totalResolved} icon={CheckCircle2} />
      </div>

      {/* Tabbed Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="open" className="flex items-center gap-2">
            Open
            {totalOpen > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                {totalOpen}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="in_progress" className="flex items-center gap-2">
            In progress
            {totalInProgress > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                {totalInProgress}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="resolved" className="flex items-center gap-2">
            Resolved
            {totalResolved > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                {totalResolved}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="open" className="space-y-4 mt-4">
          {openReports.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-success/50" />
                <p className="font-medium text-success">All clear</p>
                <p className="text-sm text-muted-foreground">No open issues to address</p>
              </CardContent>
            </Card>
          ) : (
            sortByPriorityThenAge(openReports).map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onStatusChange={handleStatusChange}
                onResolutionNotesChange={handleResolutionNotesChange}
                onDelete={handleDelete}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="in_progress" className="space-y-4 mt-4">
          {inProgressReports.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="p-0">
                <EmptyState
                  icon={Wrench}
                  title="No reports in progress"
                  description="Move open issues here when you start working on them."
                />
              </CardContent>
            </Card>
          ) : (
            sortByPriorityThenAge(inProgressReports).map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onStatusChange={handleStatusChange}
                onResolutionNotesChange={handleResolutionNotesChange}
                onDelete={handleDelete}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-4 mt-4">
          {resolvedReports.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="p-0">
                <EmptyState
                  icon={CheckCircle2}
                  title="No resolved reports yet"
                  description="Completed issues will appear here."
                />
              </CardContent>
            </Card>
          ) : (
            sortByPriorityThenAge(resolvedReports).map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onStatusChange={handleStatusChange}
                onResolutionNotesChange={handleResolutionNotesChange}
                onDelete={handleDelete}
              />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
