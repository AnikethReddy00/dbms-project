import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

init(); seedIfEmpty();

export async function GET(request, { params }) {
  const { course_id } = params;
  const { searchParams } = request.nextUrl;
  const term = searchParams.get("term");

  const sections = db.prepare(`
    SELECT s.section_id, s.section_number, s.term_code, s.capacity, s.status,
           s.course_id,
           i.name AS instructor,
           (SELECT COUNT(*) FROM Enrollment e
             WHERE e.section_id = s.section_id AND lower(coalesce(e.status,''))='enrolled') AS enrolled
    FROM Section s
    LEFT JOIN Instructor i ON i.instructor_id = s.instructor_id
    WHERE s.course_id = ?
      AND (? IS NULL OR s.term_code = ?)
    ORDER BY s.term_code DESC, s.section_number
  `).all(course_id, term, term);

  const sectionIds = sections.map(s => s.section_id);
  const students = sectionIds.length === 0 ? [] : db.prepare(`
    SELECT e.section_id, st.student_id, st.name
    FROM Enrollment e
    JOIN Student st ON st.student_id = e.student_id
    WHERE lower(coalesce(e.status,''))='enrolled' AND e.section_id IN (
      ${sectionIds.map(() => "?").join(",")}
    )
    ORDER BY st.name
  `).all(...sectionIds);

  return NextResponse.json({ sections, students });
}


