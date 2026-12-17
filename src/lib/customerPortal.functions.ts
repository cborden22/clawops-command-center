import { createServerFn } from "@tanstack/react-start";
import { callerFromRequest, returnOrigin, stripeClient } from "./server-backend.server";

const logStep = (step: string, details?: Record<string, unknown>) => {
  console.log(`[CUSTOMER-PORTAL] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);
};

/** Opens the Stripe billing portal for the signed-in user's own billing account. */
export const customerPortal = createServerFn({ method: "POST" }).handler(async (): Promise<{ url: string }> => {
  const user = await callerFromRequest();
  if (!user?.email) throw new Error("Please sign in to manage billing.");

  let customerId: string | undefined;
  try {
    const stripe = stripeClient();
    const customers = await stripe.customers.list({ email: user.email, limit: 10 });
    const customer = customers.data.find((item) => item.metadata?.["user_id"] === user.id) ?? customers.data[0];
    customerId = customer?.id;
    if (customerId) {
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${returnOrigin()}/settings`,
      });
      logStep("Portal session created", { sessionId: portalSession.id, userId: user.id });
      return { url: portalSession.url };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message });
    throw new Error("Billing portal could not be opened. Please try again.");
  }
  throw new Error("No billing account was found for this user.");
});
