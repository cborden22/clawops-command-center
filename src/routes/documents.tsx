import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

export const Route = createFileRoute("/documents")({
  component: () => <Navigate to="/locations?tab=agreements" replace />,
});
