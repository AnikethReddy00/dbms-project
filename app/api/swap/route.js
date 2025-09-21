// app/api/swap/route.js
import { NextResponse } from "next/server";
import { init, seedIfEmpty } from "@/lib/db";
import { swapNow } from "@/lib/logic";

init(); seedIfEmpty();

export async function POST(req) {
  const { student_id, drop_section_id, add_section_id } = await req.json();
  if (!student_id || !drop_section_id || !add_section_id)
    return NextResponse.json({ ok:false, why:"student_id, drop_section_id, add_section_id required" }, { status: 400 });

  const r = swapNow(Number(student_id), Number(drop_section_id), Number(add_section_id));
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
