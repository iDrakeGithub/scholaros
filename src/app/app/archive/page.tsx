"use client";

import { useEffect, useState } from "react";
import { ArchiveRestore, RotateCcw } from "lucide-react";
import { apiRequest, formatDate } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, StatusPill } from "@/components/ui/empty-state";

const resources = ["subjects", "tasks", "chapters", "modules", "assessments", "resources", "goals", "paper_documents"] as const;
type Resource = typeof resources[number];
type Archived = { id: string; name?: string; title?: string; original_name?: string; archived_at: string; };

export default function ArchivePage() {
  const [resource, setResource] = useState<Resource>("tasks");
  const [data, setData] = useState<Archived[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(nextResource = resource) {
    setLoading(true); setError(null);
    try { const response = await fetch(`/api/data/${nextResource}?archivedOnly=true`, { cache: "no-store" }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Unable to load archive."); setData(payload.data ?? []); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load archive."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(resource); }, [resource]);

  async function restore(item: Archived) {
    setBusyId(item.id);
    try { await apiRequest(`/api/data/${resource}/${item.id}/restore`, { method: "POST" }); await load(resource); window.dispatchEvent(new Event("scholar:data-updated")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to restore item."); }
    finally { setBusyId(null); }
  }

  return <>
    <PageHeader eyebrow="RECOVERABLE RECORDS" title="Archive." description="Items you archive are hidden from your active workspace and can be restored here." action={<StatusPill>{data.length} archived items</StatusPill>} />
    <div className="filter-row" style={{ marginBottom: 14 }}>{resources.map((item) => <button key={item} className={`button ${resource === item ? "button-primary" : "button-secondary"} button-small`} onClick={() => setResource(item)}>{item.replace("_", " ")}</button>)}</div>
    {error && <p className="form-error">{error}</p>}
    <div className="surface">{loading ? <div className="empty-state">Loading archive…</div> : data.length === 0 ? <EmptyState title="Nothing archived here" description={`There are no archived ${resource.replace("_", " ")} records.`} icon={<ArchiveRestore size={18} />} /> : <div className="data-table-wrap" style={{ border: 0 }}><table className="data-table"><thead><tr><th>Record</th><th>Archived</th><th /></tr></thead><tbody>{data.map((item) => <tr key={item.id}><td><strong>{item.name ?? item.title ?? item.original_name ?? "Untitled record"}</strong></td><td>{item.archived_at ? formatDate(item.archived_at) : "—"}</td><td><button className="button button-secondary button-small" disabled={busyId === item.id} onClick={() => restore(item)}><RotateCcw size={12} />{busyId === item.id ? "Restoring…" : "Restore"}</button></td></tr>)}</tbody></table></div>}</div>
  </>;
}
