"use client";
import { useEffect, useState } from "react";
import { getTheme, onThemeChange, toggleTheme } from "@/lib/theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [crt, setCrt] = useState(false);
  useEffect(() => {
    setCrt(getTheme() === "crt");
    return onThemeChange(() => setCrt(getTheme() === "crt"));
  }, []);
  return (
    <button type="button" aria-pressed={crt} onClick={toggleTheme} className={className}>
      CRT: {crt ? "on" : "off"}
    </button>
  );
}