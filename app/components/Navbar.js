"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { useState } from "react";
import { useAuth } from "../auth-context";
import Sidebar from "./Sidebar";

export default function Navbar() {
  const auth = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <motion.header 
      className="sticky top-0 z-50 w-full glass border-b border-white/20"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <motion.div 
          className="flex items-center space-x-2"
          whileHover={{ scale: 1.05 }}
        >
          <div className="w-8 h-8 bg-gradient-to-br from-[#6C63FF] to-[#8B7FFF] rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">E</span>
          </div>
          <span className="text-xl font-bold text-gray-800">EduPortal</span>
        </motion.div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
          onClick={() => setSidebarOpen(true)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-8">
          <Link href="/" className="text-gray-600 hover:text-[#6C63FF] transition-colors duration-200 font-medium">
            Home
          </Link>
          {auth.user && (
            <>
              <Link href="/dashboard" className="text-gray-600 hover:text-[#6C63FF] transition-colors duration-200 font-medium">
                Dashboard
              </Link>
              {auth.role === "student" && (
                <Link href="/enroll" className="text-gray-600 hover:text-[#6C63FF] transition-colors duration-200 font-medium">
                  Enroll
                </Link>
              )}
            </>
          )}
        </nav>

        {/* User Status */}
        <div className="flex items-center space-x-4">
          {auth.user ? (
            <motion.div 
              className="flex items-center space-x-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-[#6C63FF] to-[#8B7FFF] rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">
                    {auth.user.name?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div className="hidden sm:block text-sm">
                  <div className="font-medium text-gray-800">{auth.user.name}</div>
                  <div className="text-xs text-gray-500">{auth.role} • {auth.term}</div>
                </div>
              </div>
              <motion.button
                onClick={() => auth.setUser(null)}
                className="px-3 py-1 text-sm text-gray-600 hover:text-red-600 transition-colors duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Sign Out
              </motion.button>
            </motion.div>
          ) : (
            <motion.span 
              className="text-sm text-gray-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              Not signed in
            </motion.span>
          )}
        </div>
      </div>
      
      {/* Mobile Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </motion.header>
  );
}
