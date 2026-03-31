import express, { Express, Request, Response } from "express";
import Stripe from "stripe";
import { getDb } from "./db";
import { payments } from "../drizzle/schema";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-02-25.clover",
});

export function registerStripeWebhook(app: Express) {
  // MUST use express.raw before json middleware
  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    async (req: Request, res: Response) => {
      const sig = req.headers["stripe-signature"];
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      let event: Stripe.Event;

      try {
        if (!webhookSecret || !sig) {
          // No webhook secret configured — accept raw body for testing
          event = JSON.parse(req.body.toString()) as Stripe.Event;
        } else {
          event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        }
      } catch (err: any) {
        console.error(
          "[Stripe Webhook] Signature verification failed:",
          err.message
        );
        return res.status(400).json({ error: `Webhook Error: ${err.message}` });
      }

      // Handle test events
      if (event.id.startsWith("evt_test_")) {
        console.log(
          "[Stripe Webhook] Test event detected, returning verification response"
        );
        return res.json({ verified: true });
      }

      console.log(`[Stripe Webhook] Event: ${event.type} | ID: ${event.id}`);

      try {
        const db = await getDb();
        if (!db) {
          console.warn("[Stripe Webhook] DB not available");
          return res.json({ received: true });
        }

        switch (event.type) {
          case "payment_intent.succeeded": {
            const pi = event.data.object as Stripe.PaymentIntent;
            const userId = pi.metadata?.user_id
              ? parseInt(pi.metadata.user_id)
              : null;
            const customerId = pi.metadata?.customer_id
              ? parseInt(pi.metadata.customer_id)
              : null;
            const invoiceId = pi.metadata?.invoice_id
              ? parseInt(pi.metadata.invoice_id)
              : null;
            const method =
              pi.payment_method_types?.[0] === "us_bank_account"
                ? "ach"
                : "card";

            if (userId && customerId && invoiceId) {
              await db.insert(payments).values({
                customerId,
                invoiceId,
                amount: String(pi.amount / 100),
                method: method as any,
                status: "completed",
                stripePaymentIntentId: pi.id,
                paidAt: new Date(),
              });
              console.log(`[Stripe Webhook] Payment recorded: ${pi.id}`);
            }
            break;
          }

          case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            console.log(`[Stripe Webhook] Checkout completed: ${session.id}`);
            // Payment is handled via payment_intent.succeeded
            break;
          }

          case "payment_intent.payment_failed": {
            const pi = event.data.object as Stripe.PaymentIntent;
            console.log(`[Stripe Webhook] Payment failed: ${pi.id}`);
            break;
          }

          default:
            console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
        }
      } catch (err) {
        console.error("[Stripe Webhook] Processing error:", err);
      }

      return res.json({ received: true });
    }
  );
}
