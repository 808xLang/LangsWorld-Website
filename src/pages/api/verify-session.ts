import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { adminDb } from "../../lib/firebaseAdmin";
import { downloadLink, type StoredBeat } from "../../lib/downloadLink";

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
    const beatId = session.metadata?.beatId; // a beat id, or "bundle"

    if (!packageId || !beatId) {
      return res.status(400).json({ error: "Missing purchase info on session" });
    }

    const pkgSnap = await adminDb.collection("packages").doc(packageId).get();
    const pkg = pkgSnap.data();

    if (!pkg) {
      return res.status(404).json({ error: "Package not found" });
    }

    const storedBeats = (pkg.beats ?? []) as StoredBeat[];

    if (beatId === "bundle") {
      const beats = await Promise.all(
        storedBeats.map(async (b) => ({
          name: b.name,
          url: await downloadLink(b),
        })),
      );
      return res.status(200).json({
        type: "bundle",
        packageTitle: pkg.title,
        beats,
      });
    }

    const beat = storedBeats.find((b) => b.id === beatId);
    if (!beat) {
      return res.status(404).json({ error: "Beat not found" });
    }

    return res.status(200).json({
      type: "single",
      beatName: beat.name,
      beatUrl: await downloadLink(beat),
    });
  } catch (error) {
    console.error("Error verifying session:", error);
    return res.status(500).json({ error: "Could not verify session" });
  }
}