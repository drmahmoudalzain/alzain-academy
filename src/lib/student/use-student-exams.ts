"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentExams,
  type StudentExam,
  type StudentExamCourse,
} from "./exams";

export type StudentExamsStatus = "loading" | "ready" | "error";

export function useStudentExams() {
  const [status, setStatus] = useState<StudentExamsStatus>("loading");
  const [exams, setExams] = useState<StudentExam[]>([]);
  const [courses, setCourses] = useState<StudentExamCourse[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    upcoming: 0,
    open: 0,
    average: 0,
  });

  useEffect(() => {
    let active = true;

    void fetchStudentExams()
      .then((data) => {
        if (!active) return;
        setExams(data.exams);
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
      const data = await fetchStudentExams();
      setExams(data.exams);
      setCourses(data.courses);
      setStats(data.stats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, exams, courses, stats, refresh };
}
