import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import RevenueTracker from "@/pages/RevenueTracker";

export const Route = createFileRoute("/_app/revenue")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewRevenue">
          <RevenueTracker />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
