import type { ReactNode } from "react";

export function StatCard({ label, value, foot, icon }: { label: string; value: string | number; foot: string; icon?: ReactNode }) {
  return <div className="stat-card"><div className="stat-label"><span>{label}</span>{icon && <span className="stat-icon">{icon}</span>}</div><strong className="stat-value">{value}</strong><div className="stat-foot">{foot}</div></div>;
}
