"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchTeacherLectures,
  type TeacherLecture,
  type TeacherLectureCourse,
} from "./lectures";

export type TeacherLecturesStatus = "loading" | "ready" | "error";

export function useTeacherLectures() {
  const [status, setStatus] = useState<TeacherLecturesStatus>("loading");
  const [lectures, setLectures] = useState<TeacherLecture[]>([]);
  const [courses, setCourses] = useState<TeacherLectureCourse[]>([]);
  const [attendanceAvailable, setAttendanceAvailable] = useState(false);

  useEffect(() => {
    let active = true;

    void fetchTeacherLectures()
      .then((data) => {
        if (!active) return;
        setLectures(data.lectures);
        setCourses(data.courses);
        setAttendanceAvailable(data.attendanceAvailable);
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
      const data = await fetchTeacherLectures();
      setLectures(data.lectures);
      setCourses(data.courses);
      setAttendanceAvailable(data.attendanceAvailable);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  return { status, lectures, courses, attendanceAvailable, refresh };
}
