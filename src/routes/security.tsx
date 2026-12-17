import { createFileRoute } from "@tanstack/react-router";
import SecurityPolicy from "@/pages/legal/SecurityPolicy";

export const Route = createFileRoute("/security")({
  component: SecurityPolicy,
});
