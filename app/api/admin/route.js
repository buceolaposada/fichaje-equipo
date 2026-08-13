import { NextResponse } from "next/server";
import { readJSON, writeJSON } from "../../../lib/blobStore";

export const dynamic = "force-dynamic";

const PATH = "fichaje-data/admin.json";

export async function GET() {
  const data = await readJSON(PATH, { pin: null });
  return NextResponse.json({ hasPin: !!data.pin });
}

export async function POST(req) {
  const body = await req.json();
  const data = await readJSON(PATH, { pin: null });

  if (body.action === "create") {
    if (data.pin) {
      return NextResponse.json({ ok: false, error: "ya existe un PIN" }, { status: 400 });
    }
    await writeJSON(PATH, { pin: body.pin });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "verify") {
    return NextResponse.json({ ok: data.pin === body.pin });
  }

  return NextResponse.json({ ok: false, error: "acción desconocida" }, { status: 400 });
}
