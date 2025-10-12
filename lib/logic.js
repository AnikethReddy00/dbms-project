// lib/logic.js
import { db } from "./db.js";

// grade order (best → worst)
const G = ["A+","A","A-","B+","B","B-","C+","C","C-","D","E","F","P","NP","S","U"];
const idx = (x) => { const i = G.indexOf(String(x||"").toUpperCase()); return i < 0 ? G.length-1 : i; };
const pass = (got, need) => !need || idx(got) <= idx(need);

const toLower = (x) => String(x ?? "").toLowerCase();
const isEnrolled = (status) => toLower(status) === "enrolled";

function overlap(a1, a2, b1, b2) { return a1 < b2 && b1 < a2; }
function t2min(t) { const [h,m] = t.split(":").map(Number); return h*60 + m; }

export function prereqsOk(student_id, course_id) {
  const reqs = db.prepare(`
    SELECT p.prereq_course_id, p.min_grade, c.grade
    FROM Prerequisite p
    LEFT JOIN CompletedCourse c 
      ON c.student_id = ? AND c.course_id = p.prereq_course_id
    WHERE p.course_id = ?
  `).all(student_id, course_id);

  for (const r of reqs) {
    if (!r.grade) return { ok:false, why:`Missing prereq ${r.prereq_course_id}` };
    if (!pass(r.grade, r.min_grade)) return { ok:false, why:`Grade ${r.grade} < ${r.min_grade}` };
  }
  return { ok:true };
}

export function capacityOk(section_id) {
  const s = db.prepare(`SELECT capacity, status FROM Section WHERE section_id=?`).get(section_id);
  if (!s) return { ok:false, why:"Section not found" };
  if (toLower(s.status) === "closed") return { ok:false, why:"Section closed" };
  const cnt = db.prepare(`
    SELECT COUNT(*) AS c 
    FROM Enrollment 
    WHERE section_id=? AND lower(coalesce(status,''))='enrolled'
  `).get(section_id).c;
  return cnt < s.capacity ? { ok:true } : { ok:false, why:"Section full" };
}

// Return existing active enrollment id if present (idempotent behavior helper)
export function existingActiveEnrollment(student_id, section_id) {
  const row = db.prepare(`
    SELECT enrollment_id
    FROM Enrollment
    WHERE student_id=? AND section_id=? AND lower(coalesce(status,''))='enrolled'
  `).get(student_id, section_id);
  return row?.enrollment_id ?? null;
}

export function noTimeClash(student_id, section_id) {
  const sec = db.prepare(`SELECT term_code FROM Section WHERE section_id=?`).get(section_id);
  if (!sec) return { ok:false, why:"Section not found" };

  const mpNew = db.prepare(`SELECT day_of_week,start_time,end_time FROM MeetingPattern WHERE section_id=?`).all(section_id);
  const cur = db.prepare(`
    SELECT m.day_of_week, m.start_time, m.end_time
    FROM Enrollment e
    JOIN Section s ON s.section_id=e.section_id
    JOIN MeetingPattern m ON m.section_id=s.section_id
    WHERE e.student_id=? AND lower(coalesce(e.status,''))='enrolled' AND s.term_code=?
  `).all(student_id, sec.term_code);

  for (const n of mpNew) {
    const a1=t2min(n.start_time), a2=t2min(n.end_time);
    for (const c of cur) {
      if (c.day_of_week!==n.day_of_week) continue;
      const b1=t2min(c.start_time), b2=t2min(c.end_time);
      if (overlap(a1,a2,b1,b2)) return { ok:false, why:`Time clash on ${n.day_of_week}` };
    }
  }
  return { ok:true };
}

function entityExists(table, key, val) {
  const r = db.prepare(`SELECT 1 AS ok FROM ${table} WHERE ${key}=?`).get(val);
  return !!r;
}

// internal helper used by public enroll and swap
function _enrollInner(student_id, section_id) {
  if (!entityExists("Student", "student_id", student_id)) return { ok:false, why:"Invalid student_id" };
  const srow = db.prepare(`SELECT section_id, course_id FROM Section WHERE section_id=?`).get(section_id);
  if (!srow) return { ok:false, why:"Section not found" };

  // Idempotent short-circuit: if already actively enrolled, return same id
  const existingId = existingActiveEnrollment(student_id, section_id);
  if (existingId) {
    return { ok:true, enrollment_id: existingId, created: false };
  }

  // Run checks only when we would create a new enrollment
  for (const chk of [
    () => prereqsOk(student_id, srow.course_id),
    () => capacityOk(section_id),
    () => noTimeClash(student_id, section_id),
  ]) {
    const r = chk();
    if (!r.ok) return r;
  }

  try {
    const tx = db.transaction(() => {
      const info = db.prepare(
        `INSERT INTO Enrollment(student_id,section_id,status) VALUES (?,?, 'enrolled')`
      ).run(student_id, section_id);
      return Number(info.lastInsertRowid);
    });
    const id = tx();
    return { ok:true, enrollment_id: id, created: true };
  } catch (e) {
    // If a concurrent insert raced us, surface idempotent success
    if (String(e.message).toLowerCase().includes("unique")) {
      const id = existingActiveEnrollment(student_id, section_id);
      if (id) return { ok:true, enrollment_id: id, created: false };
    }
    return { ok:false, why:e.message };
  }
}

// public API
export function enroll(student_id, section_id) {
  return _enrollInner(student_id, section_id);
}

export function dropEnrollment(enrollment_id) {
  try {
    const tx = db.transaction(() => {
      const e = db.prepare(`
        SELECT * FROM Enrollment 
        WHERE enrollment_id=? AND lower(coalesce(status,''))='enrolled'
      `).get(enrollment_id);
      if (!e) throw new Error("Enrollment not found");
      db.prepare(`DELETE FROM Enrollment WHERE enrollment_id=?`).run(enrollment_id);
    });
    tx();
    return { ok:true };
  } catch (err) { return { ok:false, why: err.message }; }
}

export function swapNow(student_id, drop_section_id, add_section_id) {
  try {
    const tx = db.transaction(() => {
      const ins = db.prepare(`
        INSERT INTO SwapRequest(student_id,drop_section_id,add_section_id,status) 
        VALUES (?,?,?, 'pending')`);
      const { lastInsertRowid: sid } = ins.run(student_id, drop_section_id, add_section_id);

      const e = db.prepare(`
        SELECT enrollment_id FROM Enrollment 
        WHERE student_id=? AND section_id=? AND lower(coalesce(status,''))='enrolled'
      `).get(student_id, drop_section_id);
      if (!e) throw new Error("Not enrolled in drop section");

      const add = _enrollInner(student_id, add_section_id);
      if (!add.ok) throw new Error("Add failed: " + add.why);

      db.prepare(`DELETE FROM Enrollment WHERE enrollment_id=?`).run(e.enrollment_id);
      db.prepare(`UPDATE SwapRequest SET status='executed', executed_at=datetime('now') WHERE swap_id=?`).run(sid);

      return { ok:true, swap_id: sid };
    });
    return tx();
  } catch (err) { return { ok:false, why: err.message }; }
}
