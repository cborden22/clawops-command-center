import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

export const Route = createFileRoute("/commission-summary")({
  component: () => <Navigate to="/locations?tab=commissions" replace />,
});
