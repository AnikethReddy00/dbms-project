"use client";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../auth-context";
import { useState } from "react";

export default function Sidebar({ isOpen, onClose }) {
  const auth = useAuth();
  const [activeItem, setActiveItem] = useState("dashboard");

  const menuItems = [
    { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "📊" },
    { id: "enroll", label: "Enroll", href: "/enroll", icon: "📚", role: "student" },
    { id: "profile", label: "Profile", href: "/profile", icon: "👤" },
  ];

  const filteredItems = menuItems.filter(item => 
    !item.role || item.role === auth.role
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          
          {/* Sidebar */}
          <motion.div
            className="fixed left-0 top-0 h-full w-64 bg-white/95 backdrop-blur-xl border-r border-gray-200 z-50 md:hidden"
            initial={{ x: -256 }}
            animate={{ x: 0 }}
            exit={{ x: -256 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-[#6C63FF] to-[#8B7FFF] rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">E</span>
                  </div>
                  <span className="text-xl font-bold text-gray-800">EduPortal</span>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* User Info */}
              {auth.user && (
                <div className="mb-8 p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-[#6C63FF] to-[#8B7FFF] rounded-full flex items-center justify-center">
                      <span className="text-white font-medium">
                        {auth.user.name?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-800">{auth.user.name}</div>
                      <div className="text-sm text-gray-500">{auth.role} • {auth.term}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation */}
              <nav className="space-y-2">
                {filteredItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      activeItem === item.id
                        ? "bg-[#6C63FF] text-white"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-800"
                    }`}
                    onMouseEnter={() => setActiveItem(item.id)}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="font-medium">{item.label}</span>
                  </Link>
                ))}
              </nav>

              {/* Sign Out */}
              {auth.user && (
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => {
                      auth.setUser(null);
                      onClose();
                    }}
                    className="flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all duration-200 w-full"
                  >
                    <span className="text-lg">🚪</span>
                    <span className="font-medium">Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
