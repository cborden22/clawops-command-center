import { createFileRoute } from "@tanstack/react-router";
import ReportIssue from "@/pages/ReportIssue";

export const Route = createFileRoute("/m/$machineId")({
  component: ReportIssue,
});
