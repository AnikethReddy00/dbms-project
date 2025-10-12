// app/courses/[course_id]/page.js
"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useParams } from "next/navigation";

export default function CourseDetail() {
  const { course_id } = useParams();
  const sp = useSearchParams();
  const term = sp.get("term") || "";
  const [data, setData] = useState({ sections: [], students: [] });

  useEffect(() => {
    const q = term ? `?term=${encodeURIComponent(term)}` : "";
    fetch(`/api/course/${course_id}/enrollments${q}`, { cache: "no-store" })
      .then(r => r.json()).then(setData);
  }, [course_id, term]);

  const bySection = useMemo(() => {
    const map = new Map();
    data.sections.forEach(s => map.set(s.section_id, { ...s, students: [] }));
    data.students.forEach(x => {
      const s = map.get(x.section_id);
      if (s) s.students.push({ student_id: x.student_id, name: x.name });
    });
    return [...map.values()];
  }, [data]);

  return (
    <main className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Course #{course_id} — Enrollments</h1>
      {term && <p className="mb-4 text-sm text-gray-600">Term: {term}</p>}

      {bySection.length === 0 ? <p>No sections.</p> : (
        <div className="space-y-6">
          {bySection.map(s => (
            <div key={s.section_id} className="border rounded p-3">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium">
                    Section {s.section_number} — {s.instructor || "TBA"}
                  </div>
                  <div className="text-xs text-gray-600">
                    Term {s.term_code} • {s.enrolled}/{s.capacity} enrolled • status: {s.status}
                  </div>
                </div>
              </div>
              <table className="w-full text-sm border mt-3">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 border w-24">ID</th>
                    <th className="p-2 border">Student</th>
                  </tr>
                </thead>
                <tbody>
                  {s.students.length === 0 ? (
                    <tr><td className="p-2 border italic text-gray-500" colSpan={2}>No students yet</td></tr>
                  ) : s.students.map(st => (
                    <tr key={st.student_id}>
                      <td className="p-2 border">{st.student_id}</td>
                      <td className="p-2 border">{st.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}


