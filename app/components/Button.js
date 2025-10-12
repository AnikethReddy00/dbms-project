"use client";
import { motion } from "framer-motion";

const variants = {
  primary: "bg-[#6C63FF] hover:bg-[#5A52E5] text-white shadow-lg hover:shadow-xl",
  secondary: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 hover:border-gray-400",
  ghost: "bg-transparent hover:bg-gray-100 text-gray-600 hover:text-gray-800",
  danger: "bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-xl",
  success: "bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl"
};

const sizes = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-2 text-base",
  lg: "px-6 py-3 text-lg"
};

export default function Button({ 
  children, 
  variant = "primary", 
  size = "md", 
  disabled = false, 
  className = "", 
  onClick,
  ...props 
}) {
  return (
    <motion.button
      className={`
        inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-[#6C63FF] focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:transform-none
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      whileHover={!disabled ? { scale: 1.05 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
}
