import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Reports from "@/pages/Reports";

export const Route = createFileRoute("/_app/reports")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewReports">
          <Reports />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
