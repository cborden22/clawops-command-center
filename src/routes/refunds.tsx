import { createFileRoute } from "@tanstack/react-router";
import Refunds from "@/pages/legal/Refunds";

export const Route = createFileRoute("/refunds")({
  component: Refunds,
});
