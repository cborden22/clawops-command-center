import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Maintenance from "@/pages/Maintenance";

export const Route = createFileRoute("/_app/maintenance")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewMaintenance">
          <Maintenance />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
