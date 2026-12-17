import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import Today from "@/pages/Today";

export const Route = createFileRoute("/_app/today")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <Today />
      </AppLayout>
    </ProtectedRoute>
  ),
});
