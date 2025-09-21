// app/api/courses/route.js
import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

init(); seedIfEmpty();

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const dept = searchParams.get("dept");
  const q = dept
    ? db.prepare(`SELECT * FROM Course WHERE dept_code=? ORDER BY code`)
        .all(dept)
    : db.prepare(`SELECT * FROM Course ORDER BY dept_code, code`).all();
  return NextResponse.json(q);
}
