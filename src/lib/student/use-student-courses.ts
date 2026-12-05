"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentGrades,
  type StudentGradeCourse,
  type StudentGradesData,
} from "./courses";

export type StudentCoursesStatus = "loading" | "ready" | "error";

export function useStudentCourses() {
  const [status, setStatus] = useState<StudentCoursesStatus>("loading");
  const [data, setData] = useState<StudentGradesData | null>(null);
  const [courses, setCourses] = useState<StudentGradeCourse[]>([]);

  useEffect(() => {
    let active = true;

    void fetchStudentGrades()
      .then((result) => {
        if (!active) return;
        setData(result);
        setCourses(result.courses);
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
      const result = await fetchStudentGrades();
      setData(result);
      setCourses(result.courses);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, data, courses, refresh };
}
