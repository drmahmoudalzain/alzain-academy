"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentDashboard,
  type StudentDashboardData,
} from "./dashboard";

export type StudentDashboardStatus = "loading" | "ready" | "error";

export function useStudentDashboard() {
  const [status, setStatus] = useState<StudentDashboardStatus>("loading");
  const [data, setData] = useState<StudentDashboardData | null>(null);

  useEffect(() => {
    let active = true;

    void fetchStudentDashboard()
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
      const result = await fetchStudentDashboard();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, refresh };
}
