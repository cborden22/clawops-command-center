import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import Team from "@/pages/Team";

export const Route = createFileRoute("/_app/team")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <PermissionGuard requiredPermission="isOwner">
          <Team />
        </PermissionGuard>
      </AppLayout>
    </ProtectedRoute>
  ),
});
