"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchOwnerDashboard,
  type OwnerDashboardData,
} from "./dashboard";

export type OwnerDashboardStatus = "loading" | "ready" | "error";

type OwnerDashboardState = {
  status: OwnerDashboardStatus;
  data: OwnerDashboardData | null;
};

function hasCounts(data: OwnerDashboardData): boolean {
  const counts = data.counts;
  return [
    counts.students,
    counts.activeStudents,
    counts.courses,
    counts.lectures,
    counts.assessments,
    counts.staff,
  ].some((value) => value !== null);
}

export function useOwnerDashboard() {
  const [state, setState] = useState<OwnerDashboardState>({
    status: "loading",
    data: null,
  });

  useEffect(() => {
    let active = true;

    void fetchOwnerDashboard()
      .then((data) => {
        if (!active) return;
        setState({
          status: hasCounts(data) ? "ready" : "error",
          data,
        });
      })
      .catch(() => {
        if (!active) return;
        setState({ status: "error", data: null });
      });

    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading" }));

    try {
      const data = await fetchOwnerDashboard();
      setState({ status: hasCounts(data) ? "ready" : "error", data });
    } catch {
      setState({ status: "error", data: null });
    }
  }, []);

  return { ...state, refresh };
}
