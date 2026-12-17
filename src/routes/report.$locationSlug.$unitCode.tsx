import { createFileRoute } from "@tanstack/react-router";
import ReportIssue from "@/pages/ReportIssue";

export const Route = createFileRoute("/report/$locationSlug/$unitCode")({
  component: ReportIssue,
});
