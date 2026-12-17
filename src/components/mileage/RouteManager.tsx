import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Route, MapPin, Trash2, Pencil, Play, MoreVertical, Calendar
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MileageRoute, RouteStopInput } from "@/hooks/useRoutesDB";
import { RouteEditor } from "./RouteEditor";
import { RoutePreview } from "./RoutePreview";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { EmptyState } from "@/components/shared/EmptyState";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface RouteManagerProps {
  routes: MileageRoute[];
  onAddRoute: (
    name: string,
    description: string | undefined,
    stops: RouteStopInput[],
    isRoundTrip: boolean,
    scheduleFrequencyDays?: number | undefined,
    scheduleDayOfWeek?: number | undefined
  ) => Promise<MileageRoute | null>;
  onUpdateRoute: (
    id: string,
    name: string,
    description: string | undefined,
    stops: RouteStopInput[],
    isRoundTrip: boolean,
    scheduleFrequencyDays?: number | undefined,
    scheduleDayOfWeek?: number | undefined
  ) => Promise<boolean>;
  onDeleteRoute: (id: string) => Promise<boolean>;
  onRunRoute: (route: MileageRoute) => void;
  hasActiveRun?: boolean | undefined;
}

export function RouteManager({
  routes,
  onAddRoute,
  onUpdateRoute,
  onDeleteRoute,
  onRunRoute,
  hasActiveRun,
}: RouteManagerProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<MileageRoute | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState<MileageRoute | null>(null);

  const handleCreate = () => {
    setEditingRoute(undefined);
    setEditorOpen(true);
  };

  const handleEdit = (route: MileageRoute) => {
    setEditingRoute(route);
    setEditorOpen(true);
  };

  const handleDelete = (route: MileageRoute) => {
    setRouteToDelete(route);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (routeToDelete) {
      const success = await onDeleteRoute(routeToDelete.id);
      if (success) {
        toast({ title: "Route Deleted", description: `"${routeToDelete.name}" has been removed.` });
      }
    }
    setDeleteDialogOpen(false);
    setRouteToDelete(null);
  };

  const handleSave = async (
    name: string,
    description: string | undefined,
    stops: RouteStopInput[],
    isRoundTrip: boolean,
    scheduleFrequencyDays?: number | undefined,
    scheduleDayOfWeek?: number | undefined
  ): Promise<boolean> => {
    if (editingRoute) {
      const success = await onUpdateRoute(editingRoute.id, name, description, stops, isRoundTrip, scheduleFrequencyDays, scheduleDayOfWeek);
      if (success) {
        toast({ title: "Route Updated", description: `"${name}" has been saved.` });
      }
      return success;
    } else {
      const newRoute = await onAddRoute(name, description, stops, isRoundTrip, scheduleFrequencyDays, scheduleDayOfWeek);
      if (newRoute) {
        toast({ title: "Route Created", description: `"${name}" is ready to use.` });
        return true;
      }
      return false;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Save your common routes for quick trip logging
        </p>
        <Button onClick={handleCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Create route
        </Button>
      </div>

      {/* Routes List */}
      {routes.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="p-0">
            <EmptyState
              icon={Route}
              title="No routes saved yet"
              description="Build a route to guide multi-stop collection runs."
              action={
                <Button onClick={handleCreate} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create your first route
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routes.map(route => (
            <Card 
              key={route.id} 
              className="glass-card"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{route.name}</h3>
                    {route.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {route.description}
                      </p>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onRunRoute(route)}>
                        <Play className="h-4 w-4 mr-2" />
                        Start route
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEdit(route)}>
                        <Pencil className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDelete(route)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex items-center gap-3 mb-3 text-sm">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{route.stops.length} stops</span>
                  </div>
                  {route.nextScheduledDate && (
                    <span className="text-muted-foreground text-xs tabular-nums">Next {format(new Date(route.nextScheduledDate), "MMM d")}</span>
                  )}
                  <Badge variant="secondary" className="text-xs">
                    {route.totalMiles.toFixed(1)} mi
                  </Badge>
                  {route.isRoundTrip && (
                    <Badge variant="outline" className="text-xs">RT</Badge>
                  )}
                </div>

                {/* Schedule Info */}
                {route.scheduleFrequencyDays && route.scheduleDayOfWeek !== undefined && (
                  <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {route.scheduleFrequencyDays === 7 ? "Weekly" : 
                       route.scheduleFrequencyDays === 14 ? "Every 2 weeks" :
                       route.scheduleFrequencyDays === 21 ? "Every 3 weeks" : 
                       route.scheduleFrequencyDays === 30 ? "Monthly" : 
                       `Every ${route.scheduleFrequencyDays} days`} on {DAY_NAMES[route.scheduleDayOfWeek]}
                    </span>
                  </div>
                )}

                <RoutePreview route={route} compact />

                <Button
                  variant="default"
                  className="w-full mt-3 gap-2 h-11"
                  onClick={() => onRunRoute(route)}
                  disabled={hasActiveRun}
                >
                  <Play className="h-4 w-4" />
                  Start route
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <RouteEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        route={editingRoute}
        onSave={handleSave}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete route?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{routeToDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
