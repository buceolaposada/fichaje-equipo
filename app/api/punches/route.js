import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "../../../lib/blobStore";

export const dynamic = "force-dynamic";

const PATH = "fichaje-data/punches.json";

export async function GET() {
  const punches = await readJSON(PATH, []);
  return NextResponse.json(punches);
}

export async function POST(req) {
  const record = await req.json();
  const punches = await readJSON(PATH, []);
  punches.push(record);
  await writeJSON(PATH, punches);
  return NextResponse.json(punches);
}
