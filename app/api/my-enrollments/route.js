import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

init(); seedIfEmpty();

export async function GET(req) {
  const { searchParams } = req.nextUrl;
  const student_id = Number(searchParams.get("student_id"));
  const term = searchParams.get("term");

  if (!Number.isInteger(student_id) || student_id <= 0 || !term) {
    return NextResponse.json({ ok:false, why:"student_id and term required" }, { status: 400 });
  }

  const rows = db.prepare(`
    SELECT e.enrollment_id, e.section_id,
           s.section_number, s.course_id,
           c.title AS course_title, c.code AS course_code,
           i.name AS instructor
    FROM Enrollment e
    JOIN Section s ON s.section_id = e.section_id
    JOIN Course c ON c.course_id = s.course_id
    LEFT JOIN Instructor i ON i.instructor_id = s.instructor_id
    WHERE e.student_id = ?
      AND lower(coalesce(e.status,'')) = 'enrolled'
      AND s.term_code = ?
    ORDER BY c.code, s.section_number
  `).all(student_id, term);

  return NextResponse.json(rows);
}


