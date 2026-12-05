"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchGradingQueue, type GradingQueueItem } from "./grading";

export type TeacherGradingStatus = "loading" | "ready" | "error";

export function useTeacherGrading() {
  const [status, setStatus] = useState<TeacherGradingStatus>("loading");
  const [items, setItems] = useState<GradingQueueItem[]>([]);

  useEffect(() => {
    let active = true;

    void fetchGradingQueue()
      .then((rows) => {
        if (!active) return;
        setItems(rows);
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
      const rows = await fetchGradingQueue();
      setItems(rows);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, items, refresh };
}
