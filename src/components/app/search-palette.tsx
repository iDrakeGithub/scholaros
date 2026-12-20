"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Command, FileText, Search, X } from "lucide-react";

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Array<{ id: string; title: string; kind: string; href: string }>>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => { if (open) { setTerm(""); setResults([]); } }, [open]);
  useEffect(() => {
    if (!open || term.trim().length < 2) { setResults([]); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const payload = await response.json();
        setResults(payload.data ?? []);
      } catch { if (!controller.signal.aborted) setResults([]); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 180);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [open, term]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return <div className="modal-backdrop command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="command-palette" role="dialog" aria-modal="true" aria-label="Search Scholar OS">
      <div className="command-search-row"><Search size={18} /><input autoFocus placeholder="Search subjects, tasks, modules..." value={term} onChange={(event) => setTerm(event.target.value)} /><kbd>ESC</kbd><button className="icon-button" onClick={onClose} aria-label="Close search"><X size={16} /></button></div>
      <div className="command-results">
        {term.trim().length < 2 ? <div className="command-hint"><Command size={16} /> Start typing to search your academic workspace.</div> : loading ? <div className="command-hint">Searching your records…</div> : results.length === 0 ? <div className="command-hint">No matching records found.</div> : results.map((result) => {
          const Icon = result.kind === "subject" ? BookOpen : FileText;
          return <button className="command-result" key={`${result.kind}-${result.id}`} onClick={() => { onClose(); router.push(result.href); }}><span className="command-result-icon"><Icon size={16} /></span><span>{result.title}</span><small>{result.kind}</small></button>;
        })}
      </div>
      <div className="command-footer"><span>Navigate your workspace</span><span>Scholar OS search</span></div>
    </div>
  </div>;
}
