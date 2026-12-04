"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchStudentLectures,
  type StudentLectureCourse,
  type StudentLectureItem,
} from "./lectures";

export type StudentLecturesStatus = "loading" | "ready" | "error";

export function useStudentLectures() {
  const [status, setStatus] = useState<StudentLecturesStatus>("loading");
  const [lectures, setLectures] = useState<StudentLectureItem[]>([]);
  const [courses, setCourses] = useState<StudentLectureCourse[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    attended: 0,
    upcoming: 0,
    missed: 0,
  });

  useEffect(() => {
    let active = true;

    void fetchStudentLectures()
      .then((data) => {
        if (!active) return;
        setLectures(data.lectures);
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
      const data = await fetchStudentLectures();
      setLectures(data.lectures);
      setCourses(data.courses);
      setStats(data.stats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, lectures, courses, stats, refresh };
}
