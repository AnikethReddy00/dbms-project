import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";

init(); seedIfEmpty();

export async function GET() {
  const rows = db.prepare(`SELECT instructor_id, name FROM Instructor ORDER BY name`).all();
  return NextResponse.json(rows);
}


