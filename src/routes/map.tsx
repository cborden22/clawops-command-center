import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

export const Route = createFileRoute("/map")({
  component: () => <Navigate to="/locations?tab=map" replace />,
});
