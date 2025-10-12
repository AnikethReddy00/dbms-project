import { NextResponse } from "next/server";
import { init, seedIfEmpty } from "../../../lib/db.js";
import { enroll } from "../../../lib/logic.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

init(); 
seedIfEmpty();

export async function POST(request) {
  try {
    const { student_id, section_id } = await request.json();

    const sid = Number.parseInt(student_id, 10);
    const sec = Number.parseInt(section_id, 10);
    if (!Number.isInteger(sid) || sid <= 0 || !Number.isInteger(sec) || sec <= 0) {
      return NextResponse.json(
        { ok:false, why: "Valid numeric student_id & section_id required" },
        { status: 400 }
      );
    }

    const r = enroll(sid, sec);
    if (!r.ok) {
      return NextResponse.json({ ok:false, why: r.why }, { status: 400 });
    }

    // Normalize success payload: idempotent friendly
    return NextResponse.json(
      { ok:true, enrollment_id: r.enrollment_id, created: !!r.created },
      { status: 200 }
    );
  } catch (e) {
    return NextResponse.json(
      { ok:false, why: String(e.message || e) },
      { status: 400 }
    );
  }
}
