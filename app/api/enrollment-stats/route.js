import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "../../../lib/db.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

init(); seedIfEmpty();

export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const term = searchParams.get("term"); // optional

  const rows = db.prepare(`
    SELECT
      c.course_id,
      c.code,
      c.title,
      COUNT(e.enrollment_id) AS enrolled
    FROM Course c
    LEFT JOIN Section s ON s.course_id = c.course_id
    LEFT JOIN Enrollment e
      ON e.section_id = s.section_id
     AND e.status = 'enrolled'
    WHERE (? IS NULL OR s.term_code = ?)
    GROUP BY c.course_id
    ORDER BY c.code
  `).all(term, term);

  return NextResponse.json(rows);
}
