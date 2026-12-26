import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "../../lib/firebaseAdmin";
import { downloadLink, type StoredBeat } from "../../lib/downloadLink";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authHeader = req.headers.authorization ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const decoded = await adminAuth.verifyIdToken(idToken).catch(() => null);
  if (!decoded) {
    return res.status(401).json({ error: "Please sign in" });
  }

  try {
    const snapshot = await adminDb
      .collection("purchases")
      .where("uid", "==", decoded.uid)
      .get();

    const purchases = await Promise.all(
      snapshot.docs.map(async (purchaseDoc) => {
        const p = purchaseDoc.data();
        const pkgSnap = await adminDb.collection("packages").doc(p.packageId).get();
        const storedBeats = (pkgSnap.data()?.beats ?? []) as StoredBeat[];

        const owned =
          p.beatId === "bundle"
            ? storedBeats
            : storedBeats.filter((b) => b.id === p.beatId);

        const beats = await Promise.all(
          owned.map(async (b) => ({ name: b.name, url: await downloadLink(b) })),
        );

        return {
          id: purchaseDoc.id,
          type: p.beatId === "bundle" ? "bundle" : "single",
          itemName: p.itemName as string,
          packageTitle: p.packageTitle as string,
          createdAt: (p.createdAt?.toMillis?.() ?? 0) as number,
          beats,
          unavailable: beats.length === 0,
        };
      }),
    );

    purchases.sort((a, b) => b.createdAt - a.createdAt);

    res.setHeader("Cache-Control", "no-store"); // download links must never be cached
    return res.status(200).json({ purchases });
  } catch (error) {
    console.error("Error loading purchases:", error);
    return res.status(500).json({ error: "Could not load purchases" });
  }
}