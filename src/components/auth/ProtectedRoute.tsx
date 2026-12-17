import * as React from "react";
import { Redirect } from "@/components/shared/Redirect";
import { AppLoadingScreen } from "@/components/shared/PageSkeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { TrialPaywall } from "@/components/trial/TrialPaywall";

export function ProtectedRoute({ children, allowDuringTrial }: { children: React.ReactNode; allowDuringTrial?: boolean | undefined }) {
  const { user, isLoading } = useAuth();
  const { requiresTrialCheckout, isLoading: subLoading } = useFeatureAccess();

  if (isLoading || subLoading) {
    return (
      <AppLoadingScreen />
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (requiresTrialCheckout && !allowDuringTrial) {
    return <TrialPaywall />;
  }

  return <>{children}</>;
}
