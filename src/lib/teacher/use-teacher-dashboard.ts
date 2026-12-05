"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchTeacherDashboard,
  type TeacherDashboard,
} from "./dashboard";

export type TeacherDashboardStatus = "loading" | "ready" | "error";

export function useTeacherDashboard() {
  const [status, setStatus] = useState<TeacherDashboardStatus>("loading");
  const [data, setData] = useState<TeacherDashboard | null>(null);

  useEffect(() => {
    let active = true;

    void fetchTeacherDashboard()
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
      const result = await fetchTeacherDashboard();
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, refresh };
}
