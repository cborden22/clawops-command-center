import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Locations from "@/pages/Locations";

export const Route = createFileRoute("/_app/locations")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewLocations">
          <Locations />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
