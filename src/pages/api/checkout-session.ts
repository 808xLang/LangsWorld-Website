import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../components/googleSignin/config";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { packageId, beatIndex, userEmail } = req.body;

  if (!packageId) {
    return res.status(400).json({ error: "Missing packageId" });
  }

  try {
    const pkgSnap = await getDoc(doc(db, "packages", packageId));

    if (!pkgSnap.exists()) {
      return res.status(404).json({ error: "Package not found" });
    }

    const pkg = pkgSnap.data();

    // Determine what's being bought and at what price — always from Firestore, never the client
    let amount: number;
    let name: string;

    if (beatIndex === undefined || beatIndex === null) {
      // Buying the full package at bundle price
      amount = pkg.bundlePrice;
      name = `${pkg.title} (Full Package)`;
    } else {
      const beat = pkg.beats?.[beatIndex];
      if (!beat) {
        return res.status(404).json({ error: "Beat not found in package" });
      }
      amount = pkg.individualPrice;
      name = beat.name;
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: "Invalid price configuration" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      customer_email: userEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name },
            unit_amount: Math.round(amount * 100), // Stripe expects cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata: {
        packageId,
        beatIndex: beatIndex !== undefined && beatIndex !== null ? String(beatIndex) : "bundle",
      },
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/cancel`,
    });

    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return res.status(500).json({ error: "Could not create checkout session" });
  }
}