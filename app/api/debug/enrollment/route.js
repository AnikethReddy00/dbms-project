// app/api/debug/enrollment/route.js
import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "../../../../lib/db.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

init(); seedIfEmpty();

export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const sid = Number.parseInt(searchParams.get("student_id") || "", 10);
  const sec = Number.parseInt(searchParams.get("section_id") || "", 10);

  const row = db.prepare(`
    SELECT enrollment_id, student_id, section_id, status, enrolled_at
    FROM Enrollment
    WHERE student_id=? AND section_id=?
  `).get(sid, sec);

  return NextResponse.json({ exists: !!row, row });
}
