import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Crown, CreditCard, Gift, Loader2, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { TIERS } from "@/config/subscriptionTiers";
import { toast } from "@/hooks/use-toast";

export function SubscriptionManager() {
  const {
    isPro,
    isTrial,
    trialEnd,
    isComplimentary,
    subscriptionEnd,
    subscriptionStatus,
    isTeamMember,
    isLoading,
    refreshSubscription,
  } = useFeatureAccess();
  const [billingAnnual, setBillingAnnual] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const trialDaysLeft = trialEnd
    ? Math.max(0, Math.ceil((new Date(trialEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get("checkout");

    if (checkoutStatus === "success") {
      toast({
        title: "Confirming your trial",
        description: "We’re confirming your Stripe checkout. This usually takes a few seconds.",
      });

      let attempts = 0;
      const confirmSubscription = async () => {
        attempts += 1;
        await refreshSubscription();
        if (attempts < 4) {
          window.setTimeout(confirmSubscription, 2000);
        } else {
          toast({
            title: "Trial activated",
            description: "Your Pro access is ready.",
          });
        }
      };

      confirmSubscription();
      window.history.replaceState({}, "", window.location.pathname);
    }

    if (checkoutStatus === "cancel") {
      toast({
        title: "Checkout canceled",
        description: "Your account is ready. Continue to secure billing when you’re ready to activate access.",
      });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [refreshSubscription]);

  const handleUpgrade = async () => {
    setIsCheckingOut(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { billing: billingAnnual ? "annual" : "monthly", trial: true },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      toast({
        title: "Checkout Error",
        description: err instanceof Error ? err.message : "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleManage = async () => {
    setIsOpeningPortal(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to open billing portal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsOpeningPortal(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="glass-card">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-primary" />
          Subscription
        </CardTitle>
        <CardDescription>
          Manage your ClawOps plan and billing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Plan */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border">
          <div>
            <p className="font-medium">Current Plan</p>
            <p className="text-sm text-muted-foreground">
              {isComplimentary
                ? "Complimentary Pro access — no billing required"
                : isTeamMember && isPro
                ? "Pro access inherited from your team owner"
                : isTrial
                ? `Trial active · ${trialDaysLeft} day${trialDaysLeft !== 1 ? "s" : ""} left`
                : isPro
                ? `Pro plan active${subscriptionEnd ? ` · Renews ${new Date(subscriptionEnd).toLocaleDateString()}` : ""}`
                : subscriptionStatus === "past_due"
                ? "Payment needs attention — manage billing to keep access active"
                : "No active plan — start your 7-day trial to get access"}
            </p>
          </div>
          {isComplimentary ? (
            <Badge variant="secondary" className="gap-1">
              <Gift className="h-3 w-3" /> Complimentary
            </Badge>
          ) : isTrial ? (
            <Badge className="bg-primary text-primary-foreground gap-1">
              <Clock className="h-3 w-3" /> Trial
            </Badge>
          ) : isPro ? (
            <Badge className="bg-primary text-primary-foreground gap-1">
              <Crown className="h-3 w-3" /> Pro
            </Badge>
          ) : (
            <Badge variant="outline">No Plan</Badge>
          )}
        </div>

        {/* Trial checkout section for users without access */}
        {!isPro && !isComplimentary && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <Label htmlFor="billing-toggle" className="text-sm">Monthly</Label>
              <Switch
                id="billing-toggle"
                checked={billingAnnual}
                onCheckedChange={setBillingAnnual}
              />
              <Label htmlFor="billing-toggle" className="text-sm">Annual</Label>
              {billingAnnual && (
                <Badge variant="secondary" className="text-xs">
                  Save $38/yr
                </Badge>
              )}
            </div>

            <div className="p-4 rounded-lg border-2 border-primary/30 bg-primary/5 text-center space-y-2">
              <p className="text-2xl font-bold">
                {billingAnnual
                  ? `$${TIERS.PRO.annual.amount}/year`
                  : `$${TIERS.PRO.monthly.amount}/month`}
              </p>
              {billingAnnual && (
                <p className="text-sm text-muted-foreground">
                  ~$15.83/mo — 2 months free
                </p>
              )}
              <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
                <li>7-day free trial with card required</li>
                <li>Unlimited locations</li>
                <li>Up to 5 team members</li>
                <li>All features included</li>
              </ul>
            </div>

            <Button
              onClick={handleUpgrade}
              disabled={isCheckingOut}
              className="w-full gap-2"
            >
              {isCheckingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              Start Trial with Secure Billing
            </Button>
          </div>
        )}

        {/* Manage section for Pro/Trial users */}
        {isPro && !isComplimentary && (
          <Button
            variant="outline"
            onClick={handleManage}
            disabled={isOpeningPortal}
            className="w-full gap-2"
          >
            {isOpeningPortal ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="h-4 w-4" />
            )}
            Manage Subscription
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={refreshSubscription}
          className="w-full text-xs text-muted-foreground"
        >
          Refresh subscription status
        </Button>
      </CardContent>
    </Card>
  );
}
