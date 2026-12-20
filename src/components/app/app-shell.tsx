"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, Plus, Search, Command } from "lucide-react";
import { Sidebar } from "@/components/app/sidebar";
import { SearchPalette } from "@/components/app/search-palette";
import { QuickAdd } from "@/components/app/quick-add";
import { StudyTimer } from "@/components/app/study-timer";
import { AssistantPanel } from "@/components/app/assistant-panel";
import { ThemeSync } from "@/components/app/theme-sync";
import { NotificationsMenu } from "@/components/app/notifications-menu";
import { useResource } from "@/hooks/use-resource";

interface Subject { id: string; name: string; }

export function AppShell({ children, email, name }: { children: ReactNode; email?: string; name?: string }) {
  const pathname = usePathname();
  const { data: subjects, refresh: refreshSubjects } = useResource<Subject>("subjects");
  const [mobileNav, setMobileNav] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openSearch(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);

  const pageLabel = pathname === "/app" ? "Overview" : pathname.split("/").filter(Boolean).at(-1)?.replace(/-/g, " ") ?? "Workspace";
  return <div className="app-frame">
    <ThemeSync />
    <Sidebar email={email} name={name} mobileOpen={mobileNav} onClose={() => setMobileNav(false)} collapsed={sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed((value) => !value)} />
    <div className={`app-main-column ${sidebarCollapsed ? "app-main-collapsed" : ""}`} >
      <header className="topbar">
        <button className="mobile-menu-button" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19} /></button>
        <div className="topbar-breadcrumb"><span>Scholar OS</span><b>/</b><strong>{pageLabel}</strong></div>
        <div className="topbar-actions">
          <button className="global-search-button" onClick={openSearch}><Search size={16} /><span>Search anything</span><kbd><Command size={10} /> K</kbd></button>
          <StudyTimer subjects={subjects} />
          <NotificationsMenu />
          <button className="button button-primary topbar-create" onClick={() => setQuickAddOpen(true)}><Plus size={15} /><span>New task</span></button>
        </div>
      </header>
      <main className="app-content">{children}</main>
      <footer className="app-footer"><span>Scholar OS</span><span>Make learning deliberate.</span></footer>
    </div>
    <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    <QuickAdd open={quickAddOpen} subjects={subjects} onClose={() => setQuickAddOpen(false)} onCreated={() => { void refreshSubjects(); window.dispatchEvent(new Event("scholar:data-updated")); }} />
    <AssistantPanel pageContext={pathname} />
  </div>;
}
