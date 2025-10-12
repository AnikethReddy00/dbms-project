import { NextResponse } from "next/server";
import { db, init, seedIfEmpty } from "@/lib/db";
import bcrypt from "bcryptjs";

init(); seedIfEmpty();

export async function POST(req) {
  try {
    const { user_type, user_id, password } = await req.json();
    const type = String(user_type||"").toLowerCase();
    const uid = Number(user_id);
    if (!["student","instructor"].includes(type) || !Number.isInteger(uid) || uid<=0 || !password) {
      return NextResponse.json({ ok:false, why:"user_type, user_id, password required" }, { status: 400 });
    }
    // verify user exists in base tables
    const table = type === "student" ? "Student" : "Instructor";
    const exists = db.prepare(`SELECT 1 ok FROM ${table} WHERE ${type}_id = ?`).get(uid);
    if (!exists) return NextResponse.json({ ok:false, why:"User not found" }, { status: 404 });

    // Prevent resetting if already set
    const existing = db.prepare(`SELECT 1 ok FROM UserAuth WHERE user_type=? AND user_id=?`).get(type, uid);
    if (existing) {
      return NextResponse.json({ ok:false, why:"Password already set for this user" }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 10);
    try {
      db.prepare(`INSERT INTO UserAuth(user_type,user_id,password_hash) VALUES (?,?,?)`).run(type, uid, hash);
    } catch (e) {
      return NextResponse.json({ ok:false, why:String(e.message) }, { status: 400 });
    }
    return NextResponse.json({ ok:true });
  } catch (e) {
    return NextResponse.json({ ok:false, why:String(e.message||e) }, { status: 400 });
  }
}


