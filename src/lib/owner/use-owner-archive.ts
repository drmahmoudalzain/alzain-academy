"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerArchive, type OwnerArchiveData } from "./archive";

export type OwnerArchiveStatus = "loading" | "ready" | "error";

export function useOwnerArchive() {
  const [status, setStatus] = useState<OwnerArchiveStatus>("loading");
  const [data, setData] = useState<OwnerArchiveData | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;

    void fetchOwnerArchive()
      .then((result) => {
        if (!active) return;
        setData(result);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await fetchOwnerArchive();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || !data?.hasMore) return;
    const last = data.records[data.records.length - 1];
    if (!last) return;

    setLoadingMore(true);
    try {
      const next = await fetchOwnerArchive(last.id);
      setData((current) =>
        current
          ? {
              ...next,
              courses: current.courses,
              records: [...current.records, ...next.records],
            }
          : next,
      );
    } finally {
      setLoadingMore(false);
    }
  }, [data, loadingMore]);

  return { status, data, refresh, loadMore, loadingMore };
}
