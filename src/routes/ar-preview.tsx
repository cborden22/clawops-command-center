import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

export const Route = createFileRoute("/ar-preview")({
  component: () => <Navigate to="/locations" replace />,
});
