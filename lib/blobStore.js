import { put, list } from "@vercel/blob";

// El store se conectó con prefijo BLOB_PUBLIC, así que el token es BLOB_PUBLIC_READ_WRITE_TOKEN.
// Se incluye un fallback al nombre por defecto por si se reconecta sin prefijo.
const TOKEN = process.env.BLOB_PUBLIC_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;

export async function readJSON(pathname, fallback) {
  try {
    const { blobs } = await list({ prefix: pathname, token: TOKEN });
    const match = blobs.find((b) => b.pathname === pathname);
    if (!match) return fallback;
    const res = await fetch(match.url, { cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch (e) {
    return fallback;
  }
}

export async function writeJSON(pathname, data) {
  await put(pathname, JSON.stringify(data), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: TOKEN,
  });
}
