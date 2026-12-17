import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Receipts from "@/pages/Receipts";

export const Route = createFileRoute("/_app/receipts")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewRevenue">
          <Receipts />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
