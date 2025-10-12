"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";
import { useAuth } from "./auth-context";
import Card from "./components/Card";
import Button from "./components/Button";

export default function Home() {
  const router = useRouter();
  const auth = useAuth();
  const [role, setRole] = useState("student");
  const [students, setStudents] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [terms, setTerms] = useState([]);
  const [userId, setUserId] = useState("");
  const [term, setTerm] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/students").then(r=>r.json()).then(setStudents);
    fetch("/api/instructors").then(r=>r.json()).then(setInstructors);
    fetch("/api/terms").then(r=>r.json()).then(setTerms);
  }, []);

  async function doAuth() {
    if (!userId || !term || !password) { 
      toast.error("Please select user, term, and enter password"); 
      return; 
    }
    
    setLoading(true);
    const url = mode === "register" ? "/api/auth/register" : "/api/auth/login";
    const body = { user_type: role, user_id: Number(userId), password };
    
    try {
      const res = await fetch(url, { 
        method: "POST", 
        headers: { "content-type":"application/json" }, 
        body: JSON.stringify(body) 
      });
      const data = await res.json();
      
      if (!res.ok || !data?.ok) { 
        toast.error(data?.why || "Authentication failed"); 
        return; 
      }

      if (role === "student") {
        const u = students.find(s => String(s.student_id) === String(userId));
        if (!u) { toast.error("Student not found"); return; }
        auth.setRole("student"); 
        auth.setUser({ id: u.student_id, name: u.name }); 
        auth.setTerm(term);
      } else {
        const u = instructors.find(i => String(i.instructor_id) === String(userId));
        if (!u) { toast.error("Instructor not found"); return; }
        auth.setRole("instructor"); 
        auth.setUser({ id: u.instructor_id, name: u.name }); 
        auth.setTerm(term);
      }
      
      toast.success(mode === "register" ? "Password set successfully!" : "Welcome back!");
      router.push("/dashboard");
    } catch (error) {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-purple-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <Card className="relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#6C63FF]/10 to-[#8B7FFF]/10 rounded-full -translate-y-16 translate-x-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-purple-400/10 to-pink-400/10 rounded-full translate-y-12 -translate-x-12"></div>
          
          <div className="relative z-10">
            {/* Header */}
            <motion.div 
              className="text-center mb-8"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome back 👋</h1>
              <p className="text-gray-600">Sign in to continue enrolling in courses</p>
            </motion.div>

            {/* Form */}
            <motion.div 
              className="space-y-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {/* Role Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Role</label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                >
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                </select>
              </div>

              {/* User Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  {role === "student" ? "Student" : "Instructor"}
                </label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                >
                  <option value="">Select {role}</option>
                  {role === "student" 
                    ? students.map(s => (
                        <option key={s.student_id} value={s.student_id}>
                          {s.name} (#{s.student_id})
                        </option>
                      ))
                    : instructors.map(i => (
                        <option key={i.instructor_id} value={i.instructor_id}>
                          {i.name} (#{i.instructor_id})
                        </option>
                      ))
                  }
                </select>
              </div>

              {/* Term Selection */}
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

              {/* Mode Toggle */}
              <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                <button
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                    mode === 'login' 
                      ? 'bg-white text-[#6C63FF] shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  onClick={() => setMode('login')}
                >
                  Login
                </button>
                <button
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                    mode === 'register' 
                      ? 'bg-white text-[#6C63FF] shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  onClick={() => setMode('register')}
                >
                  First-time setup
                </button>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Password</label>
                <input
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#6C63FF] focus:border-transparent outline-none transition-all duration-200 bg-white/80 backdrop-blur-sm"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? "Create a secure password" : "Enter your password"}
                  onKeyPress={e => e.key === 'Enter' && doAuth()}
                />
              </div>

              {/* Submit Button */}
              <Button
                onClick={doAuth}
                disabled={!userId || !term || !password || loading}
                className="w-full"
                size="lg"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    {mode === 'register' ? "Setting up..." : "Signing in..."}
                  </div>
                ) : (
                  mode === 'register' ? "Set Password" : "Sign In"
                )}
              </Button>
            </motion.div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}