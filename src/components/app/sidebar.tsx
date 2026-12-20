"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArchiveRestore, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronLeft, GraduationCap, Home, Layers3, LogOut, Settings2, Sparkles, Target, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const navigation = [
  { label: "Home", href: "/app", icon: Home },
  { label: "My subjects", href: "/app/subjects", icon: BookOpen },
  { label: "My work", href: "/app/work", icon: CalendarDays },
  { label: "My learning", href: "/app/learning", icon: GraduationCap },
  { label: "My progress", href: "/app/progress", icon: ChartNoAxesCombined },
  { label: "AI assistant", href: "/app/assistant", icon: Sparkles }
];

export function Sidebar({ email, name, mobileOpen, onClose, collapsed, onToggleCollapsed }: { email?: string; name?: string; mobileOpen: boolean; onClose: () => void; collapsed: boolean; onToggleCollapsed: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase?.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return <>
    {mobileOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={onClose} />}
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
      <div className="sidebar-brand-row">
        <Link href="/app" className="brand-mark" aria-label="Scholar OS home"><span>S</span></Link>
        {!collapsed && <Link href="/app" className="brand-name">scholar<span>OS</span></Link>}
        <button className="sidebar-collapse" onClick={onToggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><ChevronLeft size={15} /></button>
        <button className="sidebar-mobile-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
      </div>

      {!collapsed && <div className="workspace-switcher"><div className="workspace-icon">A</div><div className="min-w-0"><strong>Academic workspace</strong><span>Personal</span></div><span className="workspace-menu">⌄</span></div>}

      <div className="nav-caption">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
          return <Link key={href} href={href} onClick={onClose} className={`nav-link ${active ? "nav-link-active" : ""}`} title={collapsed ? label : undefined}>
            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{active && <i />}
          </Link>;
        })}
      </nav>

      {!collapsed && <>
        <div className="nav-caption nav-caption-spaced">PERSONAL</div>
        <nav className="sidebar-nav" aria-label="Personal navigation">
          <Link href="/app/subjects" className="nav-link" onClick={onClose}><Layers3 size={17} /><span>Subject library</span></Link>
          <Link href="/app/progress" className="nav-link" onClick={onClose}><Target size={17} /><span>Academic goals</span></Link>
          <Link href="/app/archive" className="nav-link" onClick={onClose}><ArchiveRestore size={17} /><span>Archive</span></Link>
        </nav>
      </>}

      <div className="sidebar-bottom">
        <Link href="/app/settings" className={`nav-link ${pathname === "/app/settings" ? "nav-link-active" : ""}`} onClick={onClose} title={collapsed ? "Settings" : undefined}><Settings2 size={17} /><span>Settings</span></Link>
        <div className="profile-row">
          <div className="avatar-small">{(name || email || "S").slice(0, 1).toUpperCase()}</div>
          {!collapsed && <div className="profile-copy"><strong>{name || "Student"}</strong><span>{email || "Academic workspace"}</span></div>}
          <button className="logout-button" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
  </>;
}
