"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchTeacherAssessments,
  type TeacherAssignment,
  type TeacherAssessmentCourse,
  type TeacherExam,
} from "./assessments";

export type TeacherAssessmentsStatus = "loading" | "ready" | "error";

export function useTeacherAssessments() {
  const [status, setStatus] = useState<TeacherAssessmentsStatus>("loading");
  const [courses, setCourses] = useState<TeacherAssessmentCourse[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [exams, setExams] = useState<TeacherExam[]>([]);

  useEffect(() => {
    let active = true;

    void fetchTeacherAssessments()
      .then((data) => {
        if (!active) return;
        setCourses(data.courses);
        setAssignments(data.assignments);
        setExams(data.exams);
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
      const data = await fetchTeacherAssessments();
      setCourses(data.courses);
      setAssignments(data.assignments);
      setExams(data.exams);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, courses, assignments, exams, refresh };
}
