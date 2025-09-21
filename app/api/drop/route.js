// app/api/drop/route.js
import { NextResponse } from "next/server";
import { init, seedIfEmpty } from "@/lib/db";
import { dropEnrollment } from "@/lib/logic";

init(); seedIfEmpty();

export async function POST(req) {
  const { enrollment_id } = await req.json();
  if (!enrollment_id) return NextResponse.json({ ok:false, why:"enrollment_id required" }, { status: 400 });
  const r = dropEnrollment(Number(enrollment_id));
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
