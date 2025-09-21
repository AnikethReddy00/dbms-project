// app/page.js
"use client";
import { useEffect, useMemo, useState } from "react";

async function j(url, opts = {}) {
  const isPost = (opts.method || "").toUpperCase() === "POST";
  const r = await fetch(url, {
    cache: "no-store",
    headers: isPost
      ? { "content-type": "application/json", ...(opts.headers || {}) }
      : (opts.headers || {}),
    ...opts,
  });
  return r.json();
}

export default function Home() {
  const [stus, setStus] = useState([]);
  const [terms, setTerms] = useState([]);
  const [stu, setStu] = useState("");
  const [term, setTerm] = useState("");
  const [secs, setSecs] = useState([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    j("/api/students").then(setStus);
    j("/api/terms").then(setTerms);
  }, []);

  useEffect(() => {
    if (!term) return setSecs([]);
    j(`/api/sections?term=${encodeURIComponent(term)}`).then(setSecs);
  }, [term]);

  const sMap = useMemo(() => {
    const m = new Map();
    secs.forEach((s) => m.set(s.section_id, s));
    return m;
  }, [secs]);

  async function doEnroll(section_id) {
    setMsg("…enrolling");
    const r = await j("/api/enroll", {
      method: "POST",
      body: JSON.stringify({ student_id: Number(stu), section_id }),
    });
    setMsg(r.ok ? "enrolled" : `failed: ${r.why}`);
  }

  // placeholder for swap (not hooked to UI yet)
  async function doSwap(drop_id, add_id) {
    setMsg("…swapping");
    const r = await j("/api/swap", {
      method: "POST",
      body: JSON.stringify({
        student_id: Number(stu),
        drop_section_id: drop_id,
        add_section_id: add_id,
      }),
    });
    setMsg(r.ok ? "swapped" : `failed: ${r.why}`);
  }

  return (
    <main className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Course Enroll (demo)</h1>

      <div className="flex gap-4 items-center mb-6">
        <select
          className="border px-2 py-1"
          value={stu}
          onChange={(e) => setStu(e.target.value)}
        >
          <option value="">Select student</option>
          {stus.map((s) => (
            <option key={s.student_id} value={s.student_id}>
              {s.name} (#{s.student_id})
            </option>
          ))}
        </select>

        <select
          className="border px-2 py-1"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        >
          <option value="">Select term</option>
          {terms.map((t) => (
            <option key={t.term_code} value={t.term_code}>
              {t.term_code}
            </option>
          ))}
        </select>

        <span className="text-sm text-gray-600">{msg}</span>
      </div>

      {!term ? (
        <p className="text-sm text-gray-600">Pick a term to see sections.</p>
      ) : (
        <table className="w-full text-sm border">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-2 border">Section</th>
              <th className="p-2 border">Course</th>
              <th className="p-2 border">Instructor</th>
              <th className="p-2 border">Cap</th>
              <th className="p-2 border">Status</th>
              <th className="p-2 border">Action</th>
            </tr>
          </thead>
          <tbody>
            {secs.map((s) => (
              <tr key={s.section_id}>
                <td className="p-2 border">{s.section_number}</td>
                <td className="p-2 border">
                  {s.title} (#{s.course_id})
                </td>
                <td className="p-2 border">{s.instructor || "-"}</td>
                <td className="p-2 border">{s.capacity}</td>
                <td className="p-2 border">{s.status}</td>
                <td className="p-2 border">
                  <button
                    className="px-2 py-1 border rounded"
                    disabled={!stu}
                    onClick={() => doEnroll(s.section_id)}
                  >
                    Enroll
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="mt-6 text-xs text-gray-500">
        Swap demo: call <code>/api/swap</code> with{" "}
        <code>{`{ student_id, drop_section_id, add_section_id }`}</code>. Hook it
        to UI once you list current enrollments.
      </p>
    </main>
  );
}
