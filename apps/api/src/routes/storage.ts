import { Hono } from "hono";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types";

function sanitizeSegment(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export const storageRoute = new Hono<AppEnv>()
  .post("/upload", requireAuth, async (context) => {
    const formData = await context.req.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return context.json({ error: "Image file is required" }, 400);
    }

    const mimeType = (file.type || "image/jpeg").toLowerCase();
    if (!mimeType.startsWith("image/")) {
      return context.json({ error: "Only image files are allowed" }, 400);
    }

    const rawChatId =
      (formData.get("chatId") as string | null) ??
      (formData.get("sessionId") as string | null);

    const userIdSegment = sanitizeSegment(context.var.userId, "unknown");
    const chatIdSegment = sanitizeSegment(rawChatId, "general");

    const extRaw = mimeType.split("/")[1] || "jpeg";
    const safeExt = extRaw.replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpeg";

    // Key layout: images/<userId>/<chatId>/<timestamp>-<uuid>.<ext>
    const key = `images/${userIdSegment}/${chatIdSegment}/${Date.now()}-${crypto.randomUUID()}.${safeExt}`;

    const arrayBuffer = await file.arrayBuffer();

    await context.env.BUCKET.put(key, arrayBuffer, {
      httpMetadata: { contentType: mimeType },
      customMetadata: {
        userId: context.var.userId,
        chatId: chatIdSegment,
      },
    });

    const dataUrl = `data:${mimeType};base64,${arrayBufferToBase64(arrayBuffer)}`;
    const url = `/api/storage/file?key=${encodeURIComponent(key)}`;

    return context.json({ url, key, mimeType, dataUrl }, 201);
  })
  .get("/file", async (context) => {
    const key = context.req.query("key");

    if (!key || key.includes("..") || !key.startsWith("images/")) {
      return context.text("Invalid file key", 400);
    }

    const object = await context.env.BUCKET.get(key);
    if (!object) {
      return context.text("File not found", 404);
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "image/jpeg");
    }

    // Zero-copy stream directly from R2 to client (no RAM buffering)
    return new Response(object.body, { status: 200, headers });
  });
