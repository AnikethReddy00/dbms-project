// app/courses/page.js
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function CoursesPage() {
  const [term, setTerm] = useState("");
  const [terms, setTerms] = useState([]);
  const [rows, setRows] = useState([]);

  useEffect(() => { fetch("/api/terms").then(r=>r.json()).then(setTerms); }, []);
  useEffect(() => {
    const q = term ? `?term=${encodeURIComponent(term)}` : "";
    fetch(`/api/enrollment-stats${q}`, { cache: "no-store" })
      .then(r => r.json()).then(setRows);
  }, [term]);

  return (
    <main className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Courses — Enrollments</h1>

      <div className="mb-4">
        <label className="mr-2 text-sm">Term:</label>
        <select className="border px-2 py-1" value={term} onChange={e=>setTerm(e.target.value)}>
          <option value="">All</option>
          {terms.map(t => <option key={t.term_code} value={t.term_code}>{t.term_code}</option>)}
        </select>
      </div>

      <table className="w-full text-sm border">
        <thead>
          <tr className="bg-gray-50">
            <th className="p-2 border">Code</th>
            <th className="p-2 border">Title</th>
            <th className="p-2 border text-right">Enrolled</th>
            <th className="p-2 border">Open</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.course_id}>
              <td className="p-2 border">{r.code}</td>
              <td className="p-2 border">
                <Link className="underline" href={`/courses/${r.course_id}${term ? `?term=${term}` : ""}`}>
                  {r.title}
                </Link>
              </td>
              <td className="p-2 border text-right">{r.enrolled}</td>
              <td className="p-2 border">
                <Link className="text-blue-600 underline" href={`/courses/${r.course_id}${term ? `?term=${term}` : ""}`}>
                  View sections
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}


