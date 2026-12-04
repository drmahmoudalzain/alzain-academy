"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerReport, type OwnerReportData } from "./report";

export type OwnerReportStatus = "loading" | "ready" | "error";

export function useOwnerReport() {
  const [status, setStatus] = useState<OwnerReportStatus>("loading");
  const [data, setData] = useState<OwnerReportData | null>(null);

  useEffect(() => {
    let active = true;

    void fetchOwnerReport()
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
      const result = await fetchOwnerReport();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, refresh };
}
