// app/api/sections/route.js
import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

init(); seedIfEmpty();

export async function GET(req) {
  const { searchParams } = req.nextUrl;
  const course_id = searchParams.get("course_id");
  const term = searchParams.get("term");
  const rows = db.prepare(`
    SELECT s.*, c.title, i.name AS instructor, s.instructor_id,
           (
             SELECT GROUP_CONCAT(
               pc.code || CASE WHEN p.min_grade IS NOT NULL AND TRIM(p.min_grade) <> ''
                 THEN ' (≥' || p.min_grade || ')'
                 ELSE '' END,
               ', '
             )
             FROM Prerequisite p
             JOIN Course pc ON pc.course_id = p.prereq_course_id
             WHERE p.course_id = s.course_id
           ) AS prerequisites
    FROM Section s
    JOIN Course c ON c.course_id=s.course_id
    LEFT JOIN Instructor i ON i.instructor_id=s.instructor_id
    WHERE (? IS NULL OR s.course_id = ?)
      AND (? IS NULL OR s.term_code = ?)
    ORDER BY s.term_code, c.code, s.section_number
  `).all(course_id, course_id, term, term);
  return NextResponse.json(rows);
}
