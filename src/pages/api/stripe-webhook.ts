import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { adminDb } from "../../lib/firebaseAdmin";

// Stripe signs the raw request body, so Next must not parse it first
export const config = { api: { bodyParser: false } };

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

function readRawBody(req: NextApiRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) =>
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)),
    );
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string") {
    return res.status(400).json({ error: "Missing signature" });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await readRawBody(req);
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (error) {
    console.error("Webhook signature check failed:", error);
    return res.status(400).json({ error: "Invalid signature" });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status === "paid") {
      const { packageId, beatId, uid } = session.metadata ?? {};

      if (packageId && beatId && uid) {
        try {
          const pkgSnap = await adminDb.collection("packages").doc(packageId).get();
          const pkg = pkgSnap.data();
          const beats = (pkg?.beats ?? []) as { id?: string; name: string }[];
          const packageTitle: string = pkg?.title ?? packageId;
          const itemName =
            beatId === "bundle"
              ? `${packageTitle} (Full Package)`
              : (beats.find((b) => b.id === beatId)?.name ?? "Beat");

          // The session id is the document id, so Stripe retrying the same
          // event can never create a duplicate purchase
          await adminDb
            .collection("purchases")
            .doc(session.id)
            .set({
              uid,
              email:
                session.customer_details?.email ?? session.customer_email ?? null,
              packageId,
              packageTitle,
              beatId,
              itemName,
              amountTotal: session.amount_total,
              currency: session.currency,
              createdAt: new Date(session.created * 1000),
            });
        } catch (error) {
          console.error("Could not save purchase:", error);
          return res.status(500).json({ error: "Could not save purchase" }); // Stripe retries
        }
      } else {
        console.warn("Checkout session missing purchase metadata:", session.id);
      }
    }
  }

  return res.status(200).json({ received: true });
}