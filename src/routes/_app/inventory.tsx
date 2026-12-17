import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import InventoryTracker from "@/pages/InventoryTracker";

export const Route = createFileRoute("/_app/inventory")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewInventory">
          <InventoryTracker />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
