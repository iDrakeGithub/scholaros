"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

export type ResourceEnvelope<T> = { data: T };

export function useResource<T>(resource: string, enabled = true) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<ResourceEnvelope<T[]>>(`/api/data/${resource}`);
      setData(result.data ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load records.");
    } finally {
      setLoading(false);
    }
  }, [resource, enabled]);

  useEffect(() => {
    void refresh();
    function onUpdated() { void refresh(); }
    window.addEventListener("scholar:data-updated", onUpdated);
    return () => window.removeEventListener("scholar:data-updated", onUpdated);
  }, [refresh]);
  return { data, setData, loading, error, refresh };
}
