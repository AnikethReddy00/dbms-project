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
    const row = db.prepare(`SELECT password_hash FROM UserAuth WHERE user_type=? AND user_id=?`).get(type, uid);
    if (!row) return NextResponse.json({ ok:false, why:"No password set. Register first." }, { status: 400 });
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return NextResponse.json({ ok:false, why:"Invalid credentials" }, { status: 401 });
    return NextResponse.json({ ok:true });
  } catch (e) {
    return NextResponse.json({ ok:false, why:String(e.message||e) }, { status: 400 });
  }
}


