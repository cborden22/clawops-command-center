import { createFileRoute } from "@tanstack/react-router";
import { AuthRoute } from "@/components/auth/AuthRoute";
import Auth from "@/pages/Auth";

export const Route = createFileRoute("/_app/auth")({
  component: () => (
    <AuthRoute>
      <Auth />
    </AuthRoute>
  ),
});
