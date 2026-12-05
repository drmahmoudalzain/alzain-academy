"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchStudentPoints, type StudentPointsData } from "./points";

export type StudentPointsStatus = "loading" | "ready" | "error";

export function useStudentPoints() {
  const [status, setStatus] = useState<StudentPointsStatus>("loading");
  const [data, setData] = useState<StudentPointsData | null>(null);

  useEffect(() => {
    let active = true;

    void fetchStudentPoints()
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
      const result = await fetchStudentPoints();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, refresh };
}
