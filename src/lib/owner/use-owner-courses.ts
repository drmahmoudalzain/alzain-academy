"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchOwnerCourses, type OwnerCourse } from "./courses";

export type OwnerCoursesStatus = "loading" | "ready" | "error";

export function useOwnerCourses() {
  const [status, setStatus] = useState<OwnerCoursesStatus>("loading");
  const [courses, setCourses] = useState<OwnerCourse[]>([]);

  useEffect(() => {
    let active = true;

    void fetchOwnerCourses()
      .then((data) => {
        if (!active) return;
        setCourses(data);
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
      const data = await fetchOwnerCourses();
      setCourses(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, courses, refresh };
}
