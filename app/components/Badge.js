"use client";
import { motion } from "framer-motion";

const variants = {
  success: "bg-green-100 text-green-800 border-green-200",
  warning: "bg-yellow-100 text-yellow-800 border-yellow-200",
  error: "bg-red-100 text-red-800 border-red-200",
  info: "bg-blue-100 text-blue-800 border-blue-200",
  neutral: "bg-gray-100 text-gray-800 border-gray-200",
  accent: "bg-purple-100 text-purple-800 border-purple-200"
};

export default function Badge({ children, variant = "neutral", size = "sm", className = "" }) {
  const sizeClasses = {
    xs: "px-2 py-1 text-xs",
    sm: "px-3 py-1 text-sm",
    md: "px-4 py-2 text-base"
  };

  return (
    <motion.span
      className={`inline-flex items-center rounded-full border font-medium ${variants[variant]} ${sizeClasses[size]} ${className}`}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      {children}
    </motion.span>
  );
}
