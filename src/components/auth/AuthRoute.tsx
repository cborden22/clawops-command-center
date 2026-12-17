import * as React from "react";
import { Redirect } from "@/components/shared/Redirect";
import { AppLoadingScreen } from "@/components/shared/PageSkeleton";
import { useAuth } from "@/contexts/AuthContext";

export function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <AppLoadingScreen />
    );
  }

  if (user) {
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}
