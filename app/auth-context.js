"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [role, setRole] = useState(null); // "student" | "instructor"
  const [user, setUser] = useState(null); // { id, name }
  const [term, setTerm] = useState("");
  const value = useMemo(() => ({ role, setRole, user, setUser, term, setTerm }), [role, user, term]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


