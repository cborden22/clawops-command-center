import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import CalendarPage from "@/pages/Calendar";

export const Route = createFileRoute("/_app/calendar")({
  component: () => (
    <ProtectedRoute>
      <AppLayout>
        <CalendarPage />
      </AppLayout>
    </ProtectedRoute>
  ),
});
