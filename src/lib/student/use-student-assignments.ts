"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentAssignments,
  type StudentAssignmentQuiz,
} from "./assignments";

export type StudentAssignmentsStatus = "loading" | "ready" | "error";

export function useStudentAssignments() {
  const [status, setStatus] = useState<StudentAssignmentsStatus>("loading");
  const [quizzes, setQuizzes] = useState<StudentAssignmentQuiz[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
  });

  useEffect(() => {
    let active = true;

    void fetchStudentAssignments()
      .then((data) => {
        if (!active) return;
        setQuizzes(data.quizzes);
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
      setQuizzes(data.quizzes);
      setStats(data.stats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, quizzes, stats, refresh };
}
