import type { ButtonHTMLAttributes, ReactNode } from "react";
import { BookOpen, Plus } from "lucide-react";

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="empty-state">
    <div className="empty-icon">{icon ?? <BookOpen size={19} />}</div>
    <h3>{title}</h3>
    <p>{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>;
}

export function PrimaryButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="button button-primary" {...props}>{children}</button>;
}

export function SecondaryButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="button button-secondary" {...props}>{children}</button>;
}

export function IconButton({ children, label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button className="icon-button" aria-label={label} title={label} {...props}>{children}</button>;
}

export function StatusPill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "red" | "amber" | "muted" }) {
  return <span className={`status-pill status-${tone}`}>{children}</span>;
}
