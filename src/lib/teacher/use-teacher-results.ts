"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchTeacherResults, type TeacherResult } from "./results";

export type TeacherResultsStatus = "loading" | "ready" | "error";

export function useTeacherResults() {
  const [status, setStatus] = useState<TeacherResultsStatus>("loading");
  const [results, setResults] = useState<TeacherResult[]>([]);

  useEffect(() => {
    let active = true;

    void fetchTeacherResults()
      .then((data) => {
        if (!active) return;
        setResults(data);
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
      const data = await fetchTeacherResults();
      setResults(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, results, refresh };
}
