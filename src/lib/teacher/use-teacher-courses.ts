"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchTeacherCourses,
  type TeacherCourseItem,
  type TeacherCoursesStats,
} from "./courses";

export type TeacherCoursesStatus = "loading" | "ready" | "error";

export function useTeacherCourses() {
  const [status, setStatus] = useState<TeacherCoursesStatus>("loading");
  const [courses, setCourses] = useState<TeacherCourseItem[]>([]);
  const [stats, setStats] = useState<TeacherCoursesStats>({
    total: 0,
    active: 0,
    archived: 0,
    students: 0,
  });

  useEffect(() => {
    let active = true;

    void fetchTeacherCourses()
      .then((data) => {
        if (!active) return;
        setCourses(data.courses);
        setStats(data.stats);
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
      const data = await fetchTeacherCourses();
      setCourses(data.courses);
      setStats(data.stats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, courses, stats, refresh };
}
