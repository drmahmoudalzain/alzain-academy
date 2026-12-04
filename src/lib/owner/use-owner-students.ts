"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchOwnerStudents,
  type OwnerStudent,
  type OwnerStudentCourse,
} from "./students";

export type OwnerStudentsStatus = "loading" | "ready" | "error";

export function useOwnerStudents() {
  const [status, setStatus] = useState<OwnerStudentsStatus>("loading");
  const [students, setStudents] = useState<OwnerStudent[]>([]);
  const [courses, setCourses] = useState<OwnerStudentCourse[]>([]);

  useEffect(() => {
    let active = true;

    void fetchOwnerStudents()
      .then((data) => {
        if (!active) return;
        setStudents(data.students);
        setCourses(data.courses);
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
      const data = await fetchOwnerStudents();
      setStudents(data.students);
      setCourses(data.courses);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, students, courses, refresh };
}
