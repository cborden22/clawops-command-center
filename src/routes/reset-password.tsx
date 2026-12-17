import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import ResetPassword from "@/pages/ResetPassword";

export const Route = createFileRoute("/reset-password")({
  component: () => (
    <AuthProvider>
      <ResetPassword />
    </AuthProvider>
  ),
});
