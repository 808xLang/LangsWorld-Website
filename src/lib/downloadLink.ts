import { adminStorage } from "./firebaseAdmin";

export type StoredBeat = {
  id?: string;
  name: string;
  url: string;
  fullPath?: string;
};

// Short-lived link to the full file that forces a download
export async function downloadLink(beat: StoredBeat): Promise<string> {
  if (!beat.fullPath) return beat.url; // beats uploaded before protected files existed

  const safeName = beat.name.replace(/[^\w -]+/g, "").trim() || "beat";
  const [url] = await adminStorage
    .bucket()
    .file(beat.fullPath)
    .getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + 15 * 60 * 1000,
      responseDisposition: `attachment; filename="${safeName}.mp3"`,
    });
  return url;
}