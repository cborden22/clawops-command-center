import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callerFromRequest, returnOrigin, stripeClient } from "./server-backend.server";

const PRICE_BY_BILLING = {
  monthly: "price_1Sz2PXBarnpPSLEkARaviN8t",
  annual: "price_1Sz2QkBarnpPSLEkmNjK14sW",
} as const;

const InputSchema = z
  .object({
    billing: z.enum(["monthly", "annual"], { message: "Please choose monthly or annual billing." }).default("monthly"),
    trial: z.boolean().default(true),
  })
  .default({ billing: "monthly", trial: true });

const logStep = (step: string, details?: Record<string, unknown>) => {
  console.log(`[CREATE-CHECKOUT] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);
};

/** Starts Stripe checkout for the signed-in user. The price comes from the server, never the caller. */
export const createCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<{ url: string | null }> => {
    const user = await callerFromRequest();
    if (!user?.email) throw new Error("Please sign in before starting checkout.");
    const email = user.email;

    try {
      const { billing, trial } = data;
      const stripe = stripeClient();
      const priceId = PRICE_BY_BILLING[billing];
      const price = await stripe.prices.retrieve(priceId);
      if (!price.active) throw new Error(`Configured Stripe price is inactive: ${priceId}`);

      const customers = await stripe.customers.list({ email, limit: 10 });
      const existingCustomer =
        customers.data.find((customer) => customer.metadata?.["user_id"] === user.id) ?? customers.data[0];
      const customer = existingCustomer
        ? await stripe.customers.update(existingCustomer.id, {
            email,
            metadata: { ...existingCustomer.metadata, user_id: user.id, source: "clawops" },
          })
        : await stripe.customers.create({
            email,
            metadata: { user_id: user.id, source: "clawops" },
          });

      const origin = returnOrigin();
      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        client_reference_id: user.id,
        line_items: [{ price: priceId, quantity: 1 }],
        mode: "subscription",
        payment_method_collection: trial ? "always" : "if_required",
        success_url: `${origin}/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/settings?checkout=cancel`,
        metadata: { user_id: user.id, email, source: "clawops", billing },
        subscription_data: {
          ...(trial ? { trial_period_days: 7 } : {}),
          metadata: { user_id: user.id, email, source: "clawops", billing },
        },
      });

      logStep("Checkout session created", { sessionId: session.id, userId: user.id, billing, trial });
      return { url: session.url };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logStep("ERROR", { message });
      throw new Error("Checkout could not be started. Please try again or contact support.");
    }
  });
