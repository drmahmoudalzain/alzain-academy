import { getSupabaseClient } from "@/lib/supabase";

export type OwnerLecture = {
  id: number;
  course_id: number | null;
  title: string | null;
  lecture_type: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  status: string | null;
  course_code: string | null;
  course_title: string | null;
  attendance_count: number | null;
};

export type OwnerLectureCourse = {
  id: number;
  code: string;
  title: string;
};

export type OwnerLecturesData = {
  lectures: OwnerLecture[];
  courses: OwnerLectureCourse[];
  attendanceAvailable: boolean;
};

export async function fetchOwnerLectures(): Promise<OwnerLecturesData> {
  const supabase = getSupabaseClient();

  const [lecturesResult, coursesResult] = await Promise.all([
    supabase
      .from("lectures_public")
      .select(
        "id, course_id, title, lecture_type, scheduled_at, duration_min, status",
      )
      .order("scheduled_at", { ascending: false, nullsFirst: false }),
    supabase.from("courses").select("id, code, title").order("code"),
  ]);

  if (lecturesResult.error) {
    throw new Error("تعذّر تحميل المحاضرات.");
  }

  const lectures = lecturesResult.data ?? [];
  const courses = coursesResult.data ?? [];

  let attendanceCounts: Map<number, number> | null = null;
  const lectureIds = lectures
    .map((lecture) => lecture.id)
    .filter((id): id is number => typeof id === "number");

  if (lectureIds.length > 0) {
    const { data: attendanceRows, error: attendanceError } = await supabase
      .from("attendance")
      .select("lecture_id")
      .in("lecture_id", lectureIds);

    if (!attendanceError) {
      attendanceCounts = new Map<number, number>();
      for (const row of attendanceRows ?? []) {
        attendanceCounts.set(
          row.lecture_id,
          (attendanceCounts.get(row.lecture_id) ?? 0) + 1,
        );
      }
    }
  } else {
    attendanceCounts = new Map();
  }

  const courseMap = new Map(courses.map((course) => [course.id, course]));

  return {
    attendanceAvailable: attendanceCounts !== null,
    courses,
    lectures: lectures.map((lecture) => {
      const course = lecture.course_id
        ? courseMap.get(lecture.course_id)
        : null;

      return {
        id: lecture.id ?? 0,
        course_id: lecture.course_id,
        title: lecture.title,
        lecture_type: lecture.lecture_type,
        scheduled_at: lecture.scheduled_at,
        duration_min: lecture.duration_min,
        status: lecture.status,
        course_code: course?.code ?? null,
        course_title: course?.title ?? null,
        attendance_count: attendanceCounts
          ? (attendanceCounts.get(lecture.id ?? 0) ?? 0)
          : null,
      };
    }),
  };
}
