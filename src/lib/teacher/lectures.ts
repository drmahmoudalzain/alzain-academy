import { getSupabaseClient } from "@/lib/supabase";

export type TeacherLecture = {
  id: number;
  course_id: number | null;
  title: string | null;
  description: string | null;
  lecture_type: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  status: string | null;
  youtube_url: string | null;
  live_url: string | null;
  broadcast_mode: string | null;
  broadcast_media: string | null;
  course_code: string | null;
  course_title: string | null;
  attendance_count: number | null;
};

export type TeacherLectureCourse = {
  id: number;
  code: string;
  title: string;
  archived: boolean;
};

export type TeacherLecturesData = {
  lectures: TeacherLecture[];
  courses: TeacherLectureCourse[];
  attendanceAvailable: boolean;
};

export async function fetchTeacherLectures(): Promise<TeacherLecturesData> {
  const supabase = getSupabaseClient();

  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, code, title, archived")
    .order("code");

  if (coursesError) {
    throw new Error("تعذّر تحميل مقرراتك.");
  }

  const courseList = courses ?? [];
  const courseIds = courseList.map((course) => course.id);
  const courseMap = new Map(
    courseList.map((course) => [course.id, course]),
  );

  if (courseIds.length === 0) {
    return { lectures: [], courses: courseList, attendanceAvailable: true };
  }

  const { data: lectures, error: lecturesError } = await supabase
    .from("lectures_public")
    .select(
      "id, course_id, title, description, lecture_type, scheduled_at, duration_min, status, youtube_url, live_url, broadcast_mode, broadcast_media",
    )
    .in("course_id", courseIds)
    .order("scheduled_at", { ascending: false, nullsFirst: false });

  if (lecturesError) {
    throw new Error("تعذّر تحميل محاضراتك.");
  }

  const lectureList = lectures ?? [];
  const lectureIds = lectureList
    .map((lecture) => lecture.id)
    .filter((id): id is number => typeof id === "number");

  let attendanceCounts: Map<number, number> | null = null;
  if (lectureIds.length > 0) {
    const { data: attendance, error: attendanceError } = await supabase
      .from("attendance")
      .select("lecture_id")
      .in("lecture_id", lectureIds);

    if (!attendanceError) {
      attendanceCounts = new Map();
      for (const row of attendance ?? []) {
        attendanceCounts.set(
          row.lecture_id,
          (attendanceCounts.get(row.lecture_id) ?? 0) + 1,
        );
      }
    }
  } else {
    attendanceCounts = new Map();
  }

  return {
    attendanceAvailable: attendanceCounts !== null,
    courses: courseList,
    lectures: lectureList.map((lecture) => {
      const course = lecture.course_id
        ? courseMap.get(lecture.course_id)
        : null;

      return {
        id: lecture.id ?? 0,
        course_id: lecture.course_id,
        title: lecture.title,
        description: lecture.description,
        lecture_type: lecture.lecture_type,
        scheduled_at: lecture.scheduled_at,
        duration_min: lecture.duration_min,
        status: lecture.status,
        youtube_url: lecture.youtube_url,
        live_url: lecture.live_url,
        broadcast_mode: lecture.broadcast_mode,
        broadcast_media: lecture.broadcast_media,
        course_code: course?.code ?? null,
        course_title: course?.title ?? null,
        attendance_count: attendanceCounts
          ? (attendanceCounts.get(lecture.id ?? 0) ?? 0)
          : null,
      };
    }),
  };
}
