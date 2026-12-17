import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import Settings from "@/pages/Settings";

export const Route = createFileRoute("/_app/settings")({
  component: () => (
    <ProtectedRoute allowDuringTrial>
      <AppLayout>
        <Settings />
      </AppLayout>
    </ProtectedRoute>
  ),
});
