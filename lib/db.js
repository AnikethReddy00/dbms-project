// lib/db.js
import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { parse } from "csv-parse/sync";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = path.join(ROOT, "data.db");

export const db = new Database(DB_PATH, { fileMustExist: false });

export function init() {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
  -- ===== Schema =====
  CREATE TABLE IF NOT EXISTS Department (
    dept_code TEXT PRIMARY KEY,
    name      TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Term (
    term_code TEXT PRIMARY KEY,
    start_date TEXT,
    end_date   TEXT
  );

  CREATE TABLE IF NOT EXISTS Room (
    room_id INTEGER PRIMARY KEY,
    building TEXT,
    room_number TEXT,
    capacity INTEGER
  );

  CREATE TABLE IF NOT EXISTS Course (
    course_id INTEGER PRIMARY KEY,
    dept_code TEXT REFERENCES Department(dept_code),
    code      TEXT,
    title     TEXT,
    credits   INTEGER
  );

  CREATE TABLE IF NOT EXISTS Instructor (
    instructor_id INTEGER PRIMARY KEY,
    dept_code TEXT REFERENCES Department(dept_code),
    name TEXT,
    email TEXT
  );

  CREATE TABLE IF NOT EXISTS Student (
    student_id INTEGER PRIMARY KEY,
    major_code TEXT,
    name TEXT,
    email TEXT,
    entry_year INTEGER
  );

  CREATE TABLE IF NOT EXISTS Prerequisite (
    course_id INTEGER REFERENCES Course(course_id),
    prereq_course_id INTEGER REFERENCES Course(course_id),
    min_grade TEXT,
    PRIMARY KEY (course_id, prereq_course_id)
  );

  CREATE TABLE IF NOT EXISTS Section (
    section_id INTEGER PRIMARY KEY,
    course_id INTEGER REFERENCES Course(course_id),
    term_code TEXT REFERENCES Term(term_code),
    instructor_id INTEGER REFERENCES Instructor(instructor_id),
    section_number TEXT,
    capacity INTEGER,
    status TEXT
  );

  CREATE TABLE IF NOT EXISTS MeetingPattern (
    meeting_id INTEGER PRIMARY KEY,
    section_id INTEGER REFERENCES Section(section_id),
    day_of_week TEXT,
    start_time TEXT, -- HH:MM
    end_time   TEXT, -- HH:MM
    room_id INTEGER REFERENCES Room(room_id)
  );

  CREATE TABLE IF NOT EXISTS CompletedCourse (
    student_id INTEGER REFERENCES Student(student_id),
    course_id INTEGER REFERENCES Course(course_id),
    term_code TEXT REFERENCES Term(term_code),
    grade TEXT,
    PRIMARY KEY (student_id, course_id)
  );

  CREATE TABLE IF NOT EXISTS Enrollment (
    enrollment_id INTEGER PRIMARY KEY, -- INTEGER PRIMARY KEY is fine for SQLite autoinc semantics
    student_id INTEGER REFERENCES Student(student_id),
    section_id INTEGER REFERENCES Section(section_id),
    status TEXT,
    enrolled_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS SwapRequest (
    swap_id INTEGER PRIMARY KEY,
    student_id INTEGER REFERENCES Student(student_id),
    drop_section_id INTEGER REFERENCES Section(section_id),
    add_section_id  INTEGER REFERENCES Section(section_id),
    status TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    executed_at TEXT
  );

  -- Auth table for first-time password setup and login
  CREATE TABLE IF NOT EXISTS UserAuth (
    user_type TEXT NOT NULL,             -- 'student' | 'instructor'
    user_id   INTEGER NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_type, user_id)
  );

  -- ===== Indexes =====
  CREATE INDEX IF NOT EXISTS idx_enr_student ON Enrollment(student_id);
  CREATE INDEX IF NOT EXISTS idx_enr_section ON Enrollment(section_id);
  `);

  // ===== Normalize existing data (idempotent) =====
  db.exec(`UPDATE Enrollment SET status = lower(status);`);

  // ===== Keep earliest duplicate active enrollment, drop the rest =====
  db.exec(`
    DELETE FROM Enrollment
    WHERE rowid NOT IN (
      SELECT MIN(rowid)
      FROM Enrollment
      WHERE lower(coalesce(status,''))='enrolled'
      GROUP BY student_id, section_id
    )
    AND lower(coalesce(status,''))='enrolled';
  `);

  // ===== Unique across active rows only (idempotent) =====
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS ux_enr_student_section_active_ci
    ON Enrollment(student_id, section_id)
    WHERE lower(coalesce(status,''))='enrolled';
  `);
}

function loadCsv(name) {
  const p = path.join(DATA_DIR, name);
  if (!fs.existsSync(p)) return [];
  const txt = fs.readFileSync(p, "utf8");
  return parse(txt, { columns: true, skip_empty_lines: true, trim: true });
}

export function seedIfEmpty() {
  const exists = db.prepare(`SELECT COUNT(*) AS c FROM Department`).get().c;
  if (exists > 0) return;

  const tx = db.transaction(() => {
    const ins = (sql) => db.prepare(sql);

    for (const r of loadCsv("Department.csv"))
      ins(`INSERT INTO Department(dept_code,name) VALUES (@dept_code,@name)`).run(r);

    for (const r of loadCsv("Term.csv"))
      ins(`INSERT INTO Term(term_code,start_date,end_date) VALUES (@term_code,@start_date,@end_date)`).run(r);

    for (const r of loadCsv("Room.csv"))
      ins(`INSERT INTO Room(room_id,building,room_number,capacity) VALUES (@room_id,@building,@room_number,@capacity)`).run(r);

    for (const r of loadCsv("Course.csv"))
      ins(`INSERT INTO Course(course_id,dept_code,code,title,credits) VALUES (@course_id,@dept_code,@code,@title,@credits)`).run(r);

    for (const r of loadCsv("Instructor.csv"))
      ins(`INSERT INTO Instructor(instructor_id,dept_code,name,email) VALUES (@instructor_id,@dept_code,@name,@email)`).run(r);

    for (const r of loadCsv("Student.csv"))
      ins(`INSERT INTO Student(student_id,major_code,name,email,entry_year) VALUES (@student_id,@major_code,@name,@email,@entry_year)`).run(r);

    for (const r of loadCsv("Prerequisite.csv"))
      ins(`INSERT INTO Prerequisite(course_id,prereq_course_id,min_grade) VALUES (@course_id,@prereq_course_id,@min_grade)`).run(r);

    for (const r of loadCsv("Section.csv"))
      ins(`INSERT INTO Section(section_id,course_id,term_code,instructor_id,section_number,capacity,status)
           VALUES (@section_id,@course_id,@term_code,@instructor_id,@section_number,@capacity,@status)`).run(r);

    for (const r of loadCsv("MeetingPattern.csv"))
      ins(`INSERT INTO MeetingPattern(meeting_id,section_id,day_of_week,start_time,end_time,room_id)
           VALUES (@meeting_id,@section_id,@day_of_week,@start_time,@end_time,@room_id)`).run(r);

    for (const r of loadCsv("CompletedCourse.csv"))
      ins(`INSERT INTO CompletedCourse(student_id,course_id,term_code,grade) VALUES (@student_id,@course_id,@term_code,@grade)`).run(r);

    for (const r of loadCsv("Enrollment.csv"))
      ins(`INSERT INTO Enrollment(enrollment_id,student_id,section_id,status,enrolled_at)
           VALUES (@enrollment_id,@student_id,@section_id,@status,@enrolled_at)`).run(r);

    for (const r of loadCsv("SwapRequest.csv"))
      ins(`INSERT INTO SwapRequest(swap_id,student_id,drop_section_id,add_section_id,status,created_at,executed_at)
           VALUES (@swap_id,@student_id,@drop_section_id,@add_section_id,@status,@created_at,@executed_at)`).run(r);
  });
  tx();
}
