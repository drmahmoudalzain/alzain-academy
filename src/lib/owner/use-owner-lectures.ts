"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchOwnerLectures,
  type OwnerLecture,
  type OwnerLectureCourse,
} from "./lectures";

export type OwnerLecturesStatus = "loading" | "ready" | "error";

export function useOwnerLectures() {
  const [status, setStatus] = useState<OwnerLecturesStatus>("loading");
  const [lectures, setLectures] = useState<OwnerLecture[]>([]);
  const [courses, setCourses] = useState<OwnerLectureCourse[]>([]);
  const [attendanceAvailable, setAttendanceAvailable] = useState(false);

  const apply = useCallback(
    (data: Awaited<ReturnType<typeof fetchOwnerLectures>>) => {
      setLectures(data.lectures);
      setCourses(data.courses);
      setAttendanceAvailable(data.attendanceAvailable);
      setStatus("ready");
    },
    [],
  );

  useEffect(() => {
    let active = true;

    void fetchOwnerLectures()
      .then((data) => {
        if (!active) return;
        apply(data);
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [apply]);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchOwnerLectures();
      apply(data);
    } catch {
      setStatus("error");
    }
  }, [apply]);

  return { status, lectures, courses, attendanceAvailable, refresh };
}
