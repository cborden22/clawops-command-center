import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Leads from "@/pages/Leads";

export const Route = createFileRoute("/_app/leads")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="canViewLeads">
          <Leads />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
