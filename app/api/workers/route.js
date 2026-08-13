import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "../../../lib/blobStore";

export const dynamic = "force-dynamic";

const PATH = "fichaje-data/workers.json";

export async function GET() {
  const workers = await readJSON(PATH, []);
  return NextResponse.json(workers);
}

export async function POST(req) {
  const worker = await req.json();
  const workers = await readJSON(PATH, []);
  workers.push(worker);
  await writeJSON(PATH, workers);
  return NextResponse.json(workers);
}

export async function DELETE(req) {
  const { id } = await req.json();
  const workers = await readJSON(PATH, []);
  const next = workers.filter((w) => w.id !== id);
  await writeJSON(PATH, next);
  return NextResponse.json(next);
}
