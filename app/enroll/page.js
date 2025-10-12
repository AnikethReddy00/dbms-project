"use client";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../auth-context";
import Card from "../components/Card";
import Button from "../components/Button";
import Badge from "../components/Badge";

async function j(url, opts = {}) {
  const isPost = (opts.method || "").toUpperCase() === "POST";
  const r = await fetch(url, {
    cache: "no-store",
    headers: isPost ? { "content-type": "application/json", ...(opts.headers || {}) } : (opts.headers || {}),
    ...opts,
  });
  if (!r.ok) {
    let msg = "Request failed";
    try { const t = await r.json(); msg = t.why || JSON.stringify(t); } catch { }
    throw new Error(msg);
  }
  return r.json();
}

export default function EnrollPage() {
  const auth = useAuth();
  const [stus, setStus] = useState([]);
  const [terms, setTerms] = useState([]);
  const [stu, setStu] = useState("");
  const [term, setTerm] = useState("");
  const [secs, setSecs] = useState([]);
  const [enrs, setEnrs] = useState([]);
  const [swapFor, setSwapFor] = useState(null);
  const [target, setTarget] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("course");

  useEffect(() => {
    fetch("/api/students").then(r => r.json()).then(setStus);
    fetch("/api/terms").then(r => r.json()).then(setTerms);
  }, []);

  useEffect(() => {
    if (auth.role === "student" && auth.user?.id) setStu(String(auth.user.id));
  }, [auth.role, auth.user]);

  useEffect(() => {
    if (auth.term) setTerm(auth.term);
  }, [auth.term]);

  useEffect(() => {
    if (!term) { setSecs([]); return; }
    fetch(`/api/sections?term=${encodeURIComponent(term)}`, { cache: "no-store" })
      .then(r => r.json()).then(setSecs);
  }, [term]);

  useEffect(() => {
    if (!stu || !term) { setEnrs([]); return; }
    const q = `/api/my-enrollments?student_id=${stu}&term=${encodeURIComponent(term)}`;
    fetch(q, { cache: "no-store" }).then(r => r.json()).then(setEnrs);
  }, [stu, term]);

  const secsByCourse = useMemo(() => {
    const m = new Map();
    for (const s of secs) {
      if (!m.has(s.course_id)) m.set(s.course_id, []);
      m.get(s.course_id).push(s);
    }
    return m;
  }, [secs]);

  const filteredAndSortedSections = useMemo(() => {
    let filtered = secs.filter(s => 
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.instructor?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "course": return a.title.localeCompare(b.title);
        case "instructor": return (a.instructor || "").localeCompare(b.instructor || "");
        case "capacity": return b.capacity - a.capacity;
        default: return 0;
      }
    });
  }, [secs, searchTerm, sortBy]);

  async function doEnroll(section_id) {
    if (!auth.user) { toast.error("Sign in first"); return; }
    if (!stu) return toast.error("Pick a student first");
    const sid = Number.parseInt(stu, 10);
    if (!Number.isInteger(sid) || sid <= 0) { toast.error("Pick a student"); return; }
    const t = toast.loading("Enrolling…");
    try {
      await j("/api/enroll", { method: "POST", body: JSON.stringify({ student_id: sid, section_id }) });
      toast.success("Successfully enrolled! 🎉", { id: t });
      const q = `/api/my-enrollments?student_id=${sid}&term=${encodeURIComponent(term)}`;
      setEnrs(await (await fetch(q, { cache: "no-store" })).json());
    } catch (e) { toast.error(e.message || "Failed", { id: t }); }
  }

  async function doDrop(enrollment_id) {
    if (!auth.user) { toast.error("Sign in first"); return; }
    const t = toast.loading("Dropping…");
    try {
      await j("/api/drop", { method: "POST", body: JSON.stringify({ enrollment_id }) });
      toast.success("Successfully dropped", { id: t });
      const q = `/api/my-enrollments?student_id=${stu}&term=${encodeURIComponent(term)}`;
      setEnrs(await (await fetch(q, { cache: "no-store" })).json());
    } catch (e) { toast.error(e.message || "Failed", { id: t }); }
  }

  async function doSwap() {
    if (!swapFor || !target) return;
    if (!auth.user) { toast.error("Sign in first"); return; }
    const t = toast.loading("Swapping…");
    try {
      await j("/api/swap", {
        method: "POST",
        body: JSON.stringify({ student_id: Number(stu), drop_section_id: swapFor.section_id, add_section_id: Number(target) })
      });
      toast.success("Successfully swapped! 🔄", { id: t });
      setSwapFor(null); setTarget("");
      const q = `/api/my-enrollments?student_id=${stu}&term=${encodeURIComponent(term)}`;
      setEnrs(await (await fetch(q, { cache: "no-store" })).json());
    } catch (e) { toast.error(e.message || "Failed", { id: t }); }
  }

  function getStatusBadge(status) {
    switch (status?.toLowerCase()) {
      case "open": return <Badge variant="success">Open</Badge>;
      case "closed": return <Badge variant="warning">Closed</Badge>;
      case "cancelled": return <Badge variant="error">Cancelled</Badge>;
      default: return <Badge variant="neutral">{status || "Unknown"}</Badge>;
    }
  }

  if (!auth.user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="max-w-md mx-auto text-center">
          <div className="text-6xl mb-4">🎓</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Sign In Required</h1>
          <p className="text-gray-600 mb-6">Please sign in on the home page to enroll in courses.</p>
          <Button onClick={() => window.location.href = "/"}>Go to Sign In</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Course Enrollment</h1>
          <p className="text-gray-600">Browse and enroll in courses for the current term</p>
        </motion.div>

        {/* Filters */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Student</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={stu} 
                  onChange={e => setStu(e.target.value)}
                >
                  <option value="">Select student</option>
                  {stus.map(s => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.name} (#{s.student_id})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Term</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={term} 
                  onChange={e => setTerm(e.target.value)}
                >
                  <option value="">Select term</option>
                  {terms.map(t => (
                    <option key={t.term_code} value={t.term_code}>
                      {t.term_code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Search</label>
                <input
                  type="text"
                  placeholder="Search courses or instructors..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Sort by</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={sortBy} 
                  onChange={e => setSortBy(e.target.value)}
                >
                  <option value="course">Course Name</option>
                  <option value="instructor">Instructor</option>
                  <option value="capacity">Capacity</option>
                </select>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Available Sections */}
        <motion.section 
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              Available Sections
              {term && <span className="text-lg font-normal text-gray-600 ml-2">({term})</span>}
            </h2>
            <Badge variant="info">{filteredAndSortedSections.length} courses</Badge>
          </div>

          {!term ? (
            <Card className="text-center py-12">
              <div className="text-4xl mb-4">📚</div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Select a Term</h3>
              <p className="text-gray-600">Choose a term to view available courses</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {filteredAndSortedSections.map((section, index) => (
                  <motion.div
                    key={section.section_id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <Card className="h-full flex flex-col">
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-gray-800 mb-1">
                              {section.title}
                            </h3>
                            <p className="text-sm text-gray-600">Section {section.section_number}</p>
                          </div>
                          {getStatusBadge(section.status)}
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="flex items-center text-sm text-gray-600">
                            <span className="w-20 font-medium">Instructor:</span>
                            <span>{section.instructor || "TBA"}</span>
                          </div>
                          <div className="flex items-center text-sm text-gray-600">
                            <span className="w-20 font-medium">Capacity:</span>
                            <span>{section.capacity}</span>
                          </div>
                          {section.prerequisites && (
                            <div className="text-sm">
                              <span className="font-medium text-gray-600">Prerequisites:</span>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {section.prerequisites.split(',').map((prereq, i) => (
                                  <Badge key={i} variant="neutral" size="xs">
                                    {prereq.trim()}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <Button
                        onClick={() => doEnroll(section.section_id)}
                        disabled={!auth.user || !stu || section.status?.toLowerCase() !== 'open'}
                        className="w-full"
                        variant={section.status?.toLowerCase() === 'open' ? 'primary' : 'secondary'}
                      >
                        {section.status?.toLowerCase() === 'open' ? 'Enroll' : 'Not Available'}
                      </Button>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.section>

        {/* My Enrollments */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6">My Enrollments</h2>
          
          {!stu || !term ? (
            <Card className="text-center py-12">
              <div className="text-4xl mb-4">📋</div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Select Student & Term</h3>
              <p className="text-gray-600">Choose a student and term to view enrollments</p>
            </Card>
          ) : enrs.length === 0 ? (
            <Card className="text-center py-12">
              <div className="text-4xl mb-4">🎯</div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Enrollments Yet</h3>
              <p className="text-gray-600 mb-6">Ready to explore courses? Start enrolling above!</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrs.map((enrollment, index) => (
                <motion.div
                  key={enrollment.enrollment_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Card className="h-full flex flex-col">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-800 mb-1">
                        {enrollment.course_code}
                      </h3>
                      <p className="text-sm text-gray-600 mb-3">{enrollment.course_title}</p>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-sm text-gray-600">
                          <span className="w-20 font-medium">Section:</span>
                          <span>{enrollment.section_number}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <span className="w-20 font-medium">Instructor:</span>
                          <span>{enrollment.instructor || "TBA"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => doDrop(enrollment.enrollment_id)}
                          className="flex-1"
                        >
                          Drop
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => { setSwapFor(enrollment); setTarget(""); }}
                          className="flex-1"
                        >
                          Swap
                        </Button>
                      </div>

                      <AnimatePresence>
                        {swapFor?.enrollment_id === enrollment.enrollment_id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-2 pt-2 border-t"
                          >
                            <select 
                              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none text-sm"
                              value={target} 
                              onChange={e => setTarget(e.target.value)}
                            >
                              <option value="">Select target section</option>
                              {(secsByCourse.get(enrollment.course_id) || [])
                                .filter(s => s.section_id !== enrollment.section_id)
                                .map(s => (
                                  <option key={s.section_id} value={s.section_id}>
                                    Sec {s.section_number} — {s.instructor || "TBA"} — cap {s.capacity}
                                  </option>
                                ))}
                            </select>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={doSwap}
                                disabled={!target}
                                className="flex-1"
                              >
                                Confirm Swap
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => { setSwapFor(null); setTarget(""); }}
                                className="flex-1"
                              >
                                Cancel
                              </Button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}