"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "../auth-context";
import Card from "../components/Card";
import Button from "../components/Button";
import Badge from "../components/Badge";

export default function Dashboard() {
  const auth = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.user || !auth.term) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    if (auth.role === "student") {
      fetch(`/api/my-enrollments?student_id=${auth.user.id}&term=${encodeURIComponent(auth.term)}`, { cache: "no-store" })
        .then(r => r.json())
        .then(setRows)
        .finally(() => setLoading(false));
    } else if (auth.role === "instructor") {
      fetch(`/api/instructor-sections?instructor_id=${auth.user.id}&term=${encodeURIComponent(auth.term)}`, { cache: "no-store" })
        .then(r => r.json())
        .then(setRows)
        .finally(() => setLoading(false));
    }
  }, [auth.user, auth.role, auth.term]);

  if (!auth.user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="max-w-md mx-auto text-center">
          <div className="text-6xl mb-4">🔐</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Sign In Required</h1>
          <p className="text-gray-600 mb-6">Please sign in to view your dashboard.</p>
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                {auth.role === "student" ? "My Courses" : "My Sections"}
              </h1>
              <p className="text-gray-600">
                Welcome back, {auth.user.name}! 
                <span className="ml-2">
                  <Badge variant="accent">{auth.term}</Badge>
                </span>
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm text-gray-500">Role</div>
                <Badge variant="info">{auth.role}</Badge>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <Card className="text-center">
            <div className="text-3xl mb-2">
              {auth.role === "student" ? "📚" : "👨‍🏫"}
            </div>
            <div className="text-2xl font-bold text-gray-800">{rows.length}</div>
            <div className="text-sm text-gray-600">
              {auth.role === "student" ? "Enrolled Courses" : "Teaching Sections"}
            </div>
          </Card>
          
          <Card className="text-center">
            <div className="text-3xl mb-2">📅</div>
            <div className="text-2xl font-bold text-gray-800">{auth.term}</div>
            <div className="text-sm text-gray-600">Current Term</div>
          </Card>
          
          <Card className="text-center">
            <div className="text-3xl mb-2">🎯</div>
            <div className="text-2xl font-bold text-gray-800">
              {auth.role === "student" ? "Active" : "Teaching"}
            </div>
            <div className="text-sm text-gray-600">Status</div>
          </Card>
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {loading ? (
            <Card className="text-center py-12">
              <div className="flex items-center justify-center mb-4">
                <div className="w-8 h-8 border-4 border-[#6C63FF] border-t-transparent rounded-full animate-spin"></div>
              </div>
              <p className="text-gray-600">Loading your {auth.role === "student" ? "courses" : "sections"}...</p>
            </Card>
          ) : rows.length === 0 ? (
            <Card className="text-center py-12">
              <div className="text-6xl mb-4">
                {auth.role === "student" ? "📖" : "📋"}
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                {auth.role === "student" ? "No Enrollments Yet" : "No Sections This Term"}
              </h3>
              <p className="text-gray-600 mb-6">
                {auth.role === "student" 
                  ? "You haven't enrolled in any courses for this term yet. Ready to explore?"
                  : "You don't have any teaching sections assigned for this term."
                }
              </p>
              {auth.role === "student" && (
                <Button onClick={() => window.location.href = "/enroll"}>
                  Browse Courses
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rows.map((row, index) => (
                <motion.div
                  key={auth.role === "student" ? row.enrollment_id : row.section_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <Card className="h-full flex flex-col">
                    <div className="flex-1">
                      {auth.role === "student" ? (
                        <>
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="text-lg font-bold text-gray-800 mb-1">
                                {row.course_code}
                              </h3>
                              <p className="text-sm text-gray-600">{row.course_title}</p>
                            </div>
                            <Badge variant="success">Enrolled</Badge>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center text-sm text-gray-600">
                              <span className="w-20 font-medium">Section:</span>
                              <span>{row.section_number}</span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <span className="w-20 font-medium">Instructor:</span>
                              <span>{row.instructor || "TBA"}</span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="text-lg font-bold text-gray-800 mb-1">
                                {row.code}
                              </h3>
                              <p className="text-sm text-gray-600">{row.title}</p>
                            </div>
                            <Badge 
                              variant={row.status?.toLowerCase() === 'open' ? 'success' : 
                                      row.status?.toLowerCase() === 'closed' ? 'warning' : 'neutral'}
                            >
                              {row.status}
                            </Badge>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center text-sm text-gray-600">
                              <span className="w-20 font-medium">Section:</span>
                              <span>{row.section_number}</span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <span className="w-20 font-medium">ID:</span>
                              <span>#{row.section_id}</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Term: {auth.term}</span>
                        <span>
                          {auth.role === "student" ? "Enrolled" : "Teaching"}
                        </span>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          className="mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-4">
              {auth.role === "student" && (
                <Button onClick={() => window.location.href = "/enroll"}>
                  Browse & Enroll in Courses
                </Button>
              )}
              <Button variant="secondary" onClick={() => window.location.href = "/"}>
                Account Settings
              </Button>
              <Button variant="ghost" onClick={() => auth.setUser(null)}>
                Sign Out
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}