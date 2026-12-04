"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchTeacherStudents,
  type TeacherStudent,
} from "./students";

export type TeacherStudentsStatus = "loading" | "ready" | "error";

export function useTeacherStudents() {
  const [status, setStatus] = useState<TeacherStudentsStatus>("loading");
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [courses, setCourses] = useState<
    Array<{ id: number; code: string; title: string }>
  >([]);
  const [activeEnrollments, setActiveEnrollments] = useState(0);

  useEffect(() => {
    let active = true;

    void fetchTeacherStudents()
      .then((data) => {
        if (!active) return;
        setStudents(data.students);
        setCourses(data.courses);
        setActiveEnrollments(data.activeEnrollments);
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
      const data = await fetchTeacherStudents();
      setStudents(data.students);
      setCourses(data.courses);
      setActiveEnrollments(data.activeEnrollments);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, students, courses, activeEnrollments, refresh };
}
