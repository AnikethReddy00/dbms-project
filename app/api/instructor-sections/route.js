import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

init(); seedIfEmpty();

export async function GET(req) {
  const { searchParams } = req.nextUrl;
  const instructor_id = Number(searchParams.get("instructor_id"));
  const term = searchParams.get("term");
  if (!Number.isInteger(instructor_id) || instructor_id <= 0 || !term) {
    return NextResponse.json({ ok:false, why:"instructor_id and term required" }, { status: 400 });
  }
  const rows = db.prepare(`
    SELECT s.section_id, s.section_number, s.term_code, s.capacity, s.status,
           c.title, c.code, s.course_id
    FROM Section s
    JOIN Course c ON c.course_id = s.course_id
    WHERE s.instructor_id = ? AND s.term_code = ?
    ORDER BY c.code, s.section_number
  `).all(instructor_id, term);
  return NextResponse.json(rows);
}


