import { createFileRoute } from "@tanstack/react-router";
import OwnerPortal from "@/pages/OwnerPortal";

export const Route = createFileRoute("/p/$token")({
  component: OwnerPortal,
});
