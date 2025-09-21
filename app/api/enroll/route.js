// app/api/enroll/route.js
import { NextResponse } from "next/server";
import { init, seedIfEmpty } from "@/lib/db";
import { enroll } from "@/lib/logic";

init(); seedIfEmpty();

export async function POST(req) {
  const { student_id, section_id } = await req.json();
  if (!student_id || !section_id) 
    return NextResponse.json({ ok:false, why:"student_id & section_id required" }, { status: 400 });

  const r = enroll(Number(student_id), Number(section_id));
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
