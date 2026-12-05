"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentAssignments,
  type StudentAssignment,
  type StudentAssignmentCourse,
} from "./assignments";

export type StudentAssignmentsStatus = "loading" | "ready" | "error";

export function useStudentAssignments() {
  const [status, setStatus] = useState<StudentAssignmentsStatus>("loading");
  const [assignments, setAssignments] = useState<StudentAssignment[]>([]);
  const [courses, setCourses] = useState<StudentAssignmentCourse[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    submitted: 0,
    graded: 0,
  });

  useEffect(() => {
    let active = true;

    void fetchStudentAssignments()
      .then((data) => {
        if (!active) return;
        setAssignments(data.assignments);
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
      const data = await fetchStudentAssignments();
      setAssignments(data.assignments);
      setCourses(data.courses);
      setStats(data.stats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, assignments, courses, stats, refresh };
}
