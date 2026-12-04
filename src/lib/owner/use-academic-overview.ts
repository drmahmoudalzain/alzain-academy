"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAcademicOverview,
  type AcademicOverview,
} from "./academic";

export type AcademicStatus = "loading" | "ready" | "error";

export function useAcademicOverview() {
  const [status, setStatus] = useState<AcademicStatus>("loading");
  const [data, setData] = useState<AcademicOverview | null>(null);

  useEffect(() => {
    let active = true;

    void fetchAcademicOverview()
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
      const result = await fetchAcademicOverview();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, refresh };
}
