import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  const key = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !webhookSecret) {
    console.error("Stripe webhook is not configured");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const stripe = new Stripe(key, { apiVersion: "2025-12-15.clover" });
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    );
  } catch (err) {
    const error = err as Error;
    console.error("Webhook signature verification failed:", error.message);
    return NextResponse.json(
      { error: `Webhook Error: ${error.message}` },
      { status: 400 }
    );
  }

  // Handle the checkout.session.completed event
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const credits = parseInt(session.metadata?.credits || "0", 10);

    if (!userId || credits <= 0) {
      console.error("Invalid metadata in checkout session:", {
        userId,
        credits,
      });
      return NextResponse.json(
        { error: "Invalid session metadata" },
        { status: 400 }
      );
    }

    try {
      // Add credits to user account
      await prisma.user.update({
        where: { id: userId },
        data: {
          credits: {
            increment: credits,
          },
        },
      });

      console.log(`Added ${credits} credits to user ${userId}`);
    } catch (error) {
      console.error("Error updating user credits:", error);
      return NextResponse.json(
        { error: "Failed to update user credits" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ received: true });
}

// Disable body parsing, we need the raw body for signature verification
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
