import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";
init(); seedIfEmpty();

export async function GET() {
  const rows = db.prepare(`SELECT term_code FROM Term ORDER BY term_code DESC`).all();
  return NextResponse.json(rows);
}
