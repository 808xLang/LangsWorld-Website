import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { adminAuth, adminDb } from "../../lib/firebaseAdmin";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authHeader = req.headers.authorization ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const decoded = await adminAuth.verifyIdToken(idToken).catch(() => null);
  if (!decoded) {
    return res.status(401).json({ error: "Please sign in to buy beats" });
  }

  const { packageId, beatId } = req.body;

  if (!packageId) {
    return res.status(400).json({ error: "Missing packageId" });
  }

  try {
    const pkgSnap = await adminDb.collection("packages").doc(packageId).get();
    const pkg = pkgSnap.data();

    if (!pkg) {
      return res.status(404).json({ error: "Package not found" });
    }

    // Price always comes from Firestore, never from the client
    let amount: number;
    let name: string;

    if (!beatId) {
      amount = pkg.bundlePrice;
      name = `${pkg.title} (Full Package)`;
    } else {
      const beat = pkg.beats?.find((b: { id?: string }) => b.id === beatId);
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
      customer_email: decoded.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata: {
        packageId,
        beatId: beatId ?? "bundle",
        uid: decoded.uid,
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