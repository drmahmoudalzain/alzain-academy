"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerArchive, type OwnerArchiveData } from "./archive";

export type OwnerArchiveStatus = "loading" | "ready" | "error";

export function useOwnerArchive() {
  const [status, setStatus] = useState<OwnerArchiveStatus>("loading");
  const [data, setData] = useState<OwnerArchiveData | null>(null);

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

  return { status, data, refresh };
}
