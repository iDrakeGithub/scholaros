"use client";

import { useEffect } from "react";

export function ThemeSync() {
  useEffect(() => {
    let active = true;
    async function apply() {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (!active) return;
        const theme = payload.preferences?.theme ?? "system";
        const resolved = theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
        document.documentElement.dataset.theme = resolved;
        document.documentElement.dataset.reducedMotion = payload.preferences?.reduced_motion ? "true" : "false";
        document.documentElement.dataset.highContrast = payload.preferences?.high_contrast ? "true" : "false";
      } catch { /* preferences should not block the workspace */ }
    }
    void apply();
    window.addEventListener("scholar:data-updated", apply);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => { active = false; window.removeEventListener("scholar:data-updated", apply); media.removeEventListener("change", apply); };
  }, []);
  return null;
}
