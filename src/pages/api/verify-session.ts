import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../components/googleSignin/config";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { session_id } = req.query;

  if (!session_id || typeof session_id !== "string") {
    return res.status(400).json({ error: "Missing session_id" });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status !== "paid") {
      return res.status(402).json({ error: "Payment not completed" });
    }

    const packageId = session.metadata?.packageId;
    const beatIndex = session.metadata?.beatIndex; // string: a number, or "bundle"

    if (!packageId) {
      return res.status(400).json({ error: "Missing package info on session" });
    }

    const pkgSnap = await getDoc(doc(db, "packages", packageId));
    if (!pkgSnap.exists()) {
      return res.status(404).json({ error: "Package not found" });
    }
    const pkg = pkgSnap.data();

    if (beatIndex === "bundle") {
      // Full package purchase — return every beat
      return res.status(200).json({
        type: "bundle",
        packageTitle: pkg.title,
        beats: pkg.beats, // [{ name, url, storagePath }, ...]
      });
    } else {
      // Single beat purchase
      const index = Number(beatIndex);
      const beat = pkg.beats?.[index];

      if (!beat) {
        return res.status(404).json({ error: "Beat not found" });
      }

      return res.status(200).json({
        type: "single",
        beatName: beat.name,
        beatUrl: beat.url,
      });
    }
  } catch (error) {
    console.error("Error verifying session:", error);
    return res.status(500).json({ error: "Could not verify session" });
  }
}