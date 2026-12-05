"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchOwnerAssessments,
  type OwnerAssessmentsData,
} from "./assessments";

export type OwnerAssessmentsStatus = "loading" | "ready" | "error";

export function useOwnerAssessments(track: string, level: string) {
  const [status, setStatus] = useState<OwnerAssessmentsStatus>("loading");
  const [data, setData] = useState<OwnerAssessmentsData | null>(null);

  useEffect(() => {
    let active = true;

    void fetchOwnerAssessments(track, level)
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
  }, [track, level]);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await fetchOwnerAssessments(track, level);
      setData(result);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [track, level]);

  return { status, data, refresh };
}
