import { createFileRoute } from "@tanstack/react-router";
import Cookies from "@/pages/legal/Cookies";

export const Route = createFileRoute("/cookies")({
  component: Cookies,
});
