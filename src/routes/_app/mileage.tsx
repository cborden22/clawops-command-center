import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import MileageTracker from "@/pages/MileageTracker";

export const Route = createFileRoute("/_app/mileage")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewMileage">
          <MileageTracker />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
