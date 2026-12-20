"use client";

import { useState } from "react";
import { Bell, Check, X } from "lucide-react";
import { useResource } from "@/hooks/use-resource";
import { apiRequest, formatDate } from "@/lib/api";

interface Notice { id: string; title: string; body: string; notification_type: string; read_at: string | null; created_at: string; }

export function NotificationsMenu() {
  const { data, loading, refresh } = useResource<Notice>("notifications");
  const [open, setOpen] = useState(false);
  async function markRead(item: Notice) {
    try { await apiRequest(`/api/data/notifications/${item.id}`, { method: "PATCH", body: JSON.stringify({ read_at: new Date().toISOString() }) }); await refresh(); }
    catch { /* keep prior state if update fails */ }
  }
  return <div className="timer-wrap"><button className="icon-button topbar-notification" aria-label="Notifications" title="Notifications" onClick={() => setOpen((value) => !value)}><Bell size={17} />{data.some((item) => !item.read_at) && <i className="notification-indicator" />}</button>{open && <div className="notifications-popover"><div className="timer-popover-head"><div><p className="eyebrow">INBOX</p><strong>Notifications</strong></div><button className="icon-button" aria-label="Close notifications" onClick={() => setOpen(false)}><X size={15} /></button></div>{loading ? <p className="helper-text">Loading…</p> : data.length === 0 ? <p className="helper-text" style={{ padding: "18px 0", textAlign: "center" }}>No notifications yet.</p> : data.slice(0,8).map((item) => <div className="notice-item" key={item.id}><div className="notice-dot" style={{ background: item.read_at ? "#d7d3ca" : "#a83232" }} /><div style={{ minWidth: 0, flex: 1 }}><strong>{item.title}</strong><p>{item.body}</p><span>{formatDate(item.created_at)}</span></div>{!item.read_at && <button className="icon-button" aria-label="Mark as read" onClick={() => markRead(item)}><Check size={13} /></button>}</div>)}</div>}</div>;
}
