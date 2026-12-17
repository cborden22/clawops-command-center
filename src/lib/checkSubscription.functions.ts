import { createServerFn } from "@tanstack/react-start";
import type Stripe from "stripe";
import { adminClient, bearerToken, stripeClient } from "./server-backend.server";

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export type SubscriptionStatus = {
  subscribed: boolean;
  is_complimentary: boolean;
  is_team_member: boolean;
  product_id: string | null;
  subscription_status: string | null;
  subscription_end: string | null;
  trial_active: boolean;
  trial_end: string | null;
  user_created_at: string | null;
};

const logStep = (step: string, details?: Record<string, unknown>) => {
  console.log(`[CHECK-SUBSCRIPTION] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);
};

const emptyStatus = (extra: Partial<SubscriptionStatus> = {}): SubscriptionStatus => ({
  subscribed: false,
  is_complimentary: false,
  is_team_member: false,
  product_id: null,
  subscription_status: null,
  subscription_end: null,
  trial_active: false,
  trial_end: null,
  user_created_at: null,
  ...extra,
});

const statusFromSubscription = (
  subscription: Stripe.Subscription,
  extra: Partial<SubscriptionStatus> = {},
): SubscriptionStatus => {
  const product = subscription.items.data[0]?.price.product ?? null;
  // Same field the previous service read; newer Stripe API versions may omit it.
  const periodEnd = (subscription as unknown as { current_period_end?: number | null | undefined }).current_period_end;
  return {
    subscribed: ACTIVE_STATUSES.has(subscription.status),
    is_complimentary: false,
    is_team_member: false,
    product_id: typeof product === "string" ? product : (product?.id ?? null),
    subscription_status: subscription.status,
    subscription_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    trial_active: subscription.status === "trialing",
    trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
    user_created_at: null,
    ...extra,
  };
};

type Admin = ReturnType<typeof adminClient>;

async function getUserCreatedAt(admin: Admin, userId: string, fallback: string | null): Promise<string | null> {
  const { data: profile } = await admin.from("profiles").select("created_at").eq("user_id", userId).maybeSingle();
  return (profile?.created_at as string | undefined) ?? fallback;
}

async function getValidComplimentaryAccess(admin: Admin, userId: string) {
  const { data } = await admin.from("complimentary_access").select("*").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const isExpired = data.expires_at && new Date(data.expires_at) < new Date();
  return isExpired ? null : (data as { expires_at: string | null });
}

async function findStripeCustomer(stripe: Stripe, email: string, userId: string) {
  const byMetadata = await stripe.customers
    .search({ query: `metadata['user_id']:'${userId}'`, limit: 1 })
    .catch(() => null);
  if (byMetadata?.data.length) return byMetadata.data[0] ?? null;

  const byEmail = await stripe.customers.list({ email, limit: 10 });
  return byEmail.data.find((customer) => customer.metadata?.["user_id"] === userId) ?? byEmail.data[0] ?? null;
}

async function getBestSubscription(stripe: Stripe, customerId: string) {
  const subscriptions = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
  return (
    subscriptions.data.find((sub) => sub.status === "trialing") ??
    subscriptions.data.find((sub) => sub.status === "active") ??
    subscriptions.data.find((sub) => sub.status === "past_due") ??
    subscriptions.data[0] ??
    null
  );
}

/** Who has access: complimentary accounts, team members of a paying owner, and Stripe subscribers. */
export const checkSubscription = createServerFn({ method: "POST" }).handler(async (): Promise<SubscriptionStatus> => {
  try {
    const admin = adminClient();
    const token = bearerToken();
    if (!token) {
      logStep("No auth token - returning empty status");
      return emptyStatus();
    }

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) {
      logStep("No valid session - returning empty status", { message: userError?.message });
      return emptyStatus();
    }

    const userCreatedAt = await getUserCreatedAt(admin, user.id, user.created_at ?? null);

    const ownCompAccess = await getValidComplimentaryAccess(admin, user.id);
    if (ownCompAccess) {
      return emptyStatus({
        subscribed: true,
        is_complimentary: true,
        subscription_status: "complimentary",
        subscription_end: ownCompAccess.expires_at,
        user_created_at: userCreatedAt,
      });
    }

    const stripe = stripeClient();

    const { data: membership } = await admin
      .from("team_members")
      .select("owner_user_id")
      .eq("member_user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    const ownerUserId = (membership?.owner_user_id as string | undefined) ?? null;
    const billingUserId = ownerUserId ?? user.id;
    let billingEmail = user.email;

    if (ownerUserId) {
      const ownerCompAccess = await getValidComplimentaryAccess(admin, ownerUserId);
      if (ownerCompAccess) {
        return emptyStatus({
          subscribed: true,
          is_complimentary: true,
          is_team_member: true,
          subscription_status: "complimentary",
          subscription_end: ownerCompAccess.expires_at,
          user_created_at: userCreatedAt,
        });
      }

      const { data: ownerProfile } = await admin
        .from("profiles")
        .select("email")
        .eq("user_id", ownerUserId)
        .maybeSingle();

      billingEmail = (ownerProfile?.email as string | undefined) ?? user.email;
    }

    const customer = await findStripeCustomer(stripe, billingEmail, billingUserId);
    if (!customer) {
      return emptyStatus({ is_team_member: !!ownerUserId, user_created_at: userCreatedAt });
    }

    const subscription = await getBestSubscription(stripe, customer.id);
    if (!subscription || !ACTIVE_STATUSES.has(subscription.status)) {
      return emptyStatus({
        is_team_member: !!ownerUserId,
        subscription_status: subscription?.status ?? null,
        user_created_at: userCreatedAt,
      });
    }

    return statusFromSubscription(subscription, {
      is_team_member: !!ownerUserId,
      user_created_at: userCreatedAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message });
    throw new Error("Subscription status could not be checked. Please try again.");
  }
});
