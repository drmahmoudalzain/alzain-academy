import { getSupabaseClient } from "@/lib/supabase";

export type StudentLectureItem = {
  id: number;
  course_id: number;
  course_title: string | null;
  course_code: string | null;
  course_color: string | null;
  teacher: string | null;
  title: string | null;
  description: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  lecture_type: string | null;
  attendance_open: boolean;
  attended: boolean;
  status: string;
};

export type StudentLectureCourse = {
  id: number;
  title: string;
  code: string;
  color: string | null;
};

export type StudentLecturesData = {
  stats: {
    total: number;
    attended: number;
    upcoming: number;
    missed: number;
  };
  courses: StudentLectureCourse[];
  lectures: StudentLectureItem[];
};

export type StudentLectureDetail = {
  id: number;
  title: string | null;
  description: string | null;
  course_title: string | null;
  course_code: string | null;
  teacher: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  lecture_type: string | null;
  broadcast_mode: string | null;
  broadcast_media: string | null;
  live_url: string | null;
  youtube_url: string | null;
  recording_note: string | null;
  attendance_open: boolean;
  attended: boolean;
  presence_seconds: number;
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchStudentLectures(): Promise<StudentLecturesData> {
  const { data, error } = await getSupabaseClient().rpc("student_lectures");

  if (error) {
    throw new Error("تعذّر تحميل المحاضرات.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل المحاضرات."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const stats = (payload.stats ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];
  const lectures = Array.isArray(payload.lectures)
    ? (payload.lectures as Array<Record<string, unknown>>)
    : [];

  return {
    stats: {
      total: numberValue(stats.total),
      attended: numberValue(stats.attended),
      upcoming: numberValue(stats.upcoming),
      missed: numberValue(stats.missed),
    },
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      title: String(course.title ?? ""),
      code: String(course.code ?? ""),
      color: textOrNull(course.color),
    })),
    lectures: lectures.map((lecture) => ({
      id: numberValue(lecture.id),
      course_id: numberValue(lecture.course_id),
      course_title: textOrNull(lecture.course_title),
      course_code: textOrNull(lecture.course_code),
      course_color: textOrNull(lecture.course_color),
      teacher: textOrNull(lecture.teacher),
      title: textOrNull(lecture.title),
      description: textOrNull(lecture.description),
      scheduled_at: textOrNull(lecture.scheduled_at),
      duration_min:
        lecture.duration_min === null
          ? null
          : numberValue(lecture.duration_min),
      lecture_type: textOrNull(lecture.lecture_type),
      attendance_open: lecture.attendance_open === true,
      attended: lecture.attended === true,
      status: String(lecture.status ?? "upcoming"),
    })),
  };
}

export async function fetchStudentLectureDetail(
  lectureId: number,
): Promise<StudentLectureDetail> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_lecture_detail",
    { p_lecture_id: lectureId },
  );

  if (error) throw new Error("تعذّر تحميل تفاصيل المحاضرة.");

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: { lecture?: Record<string, unknown> };
  } | null;

  if (raw?.ok === false || !raw?.data?.lecture) {
    throw new Error("تعذّر تحميل تفاصيل المحاضرة.");
  }

  const lecture = raw.data.lecture;
  return {
    id: numberValue(lecture.id),
    title: textOrNull(lecture.title),
    description: textOrNull(lecture.description),
    course_title: textOrNull(lecture.course_title),
    course_code: textOrNull(lecture.course_code),
    teacher: textOrNull(lecture.teacher),
    scheduled_at: textOrNull(lecture.scheduled_at),
    duration_min:
      lecture.duration_min === null || lecture.duration_min === undefined
        ? null
        : numberValue(lecture.duration_min),
    lecture_type: textOrNull(lecture.lecture_type),
    broadcast_mode: textOrNull(lecture.broadcast_mode),
    broadcast_media: textOrNull(lecture.broadcast_media),
    live_url: textOrNull(lecture.live_url),
    youtube_url: textOrNull(lecture.youtube_url),
    recording_note: textOrNull(lecture.recording_note),
    attendance_open: lecture.attendance_open === true,
    attended: lecture.attended === true,
    presence_seconds: numberValue(lecture.presence_seconds),
  };
}

const ATTENDANCE_ERRORS: Record<string, string> = {
  not_authenticated: "انتهت الجلسة. سجّل الدخول من جديد.",
  lecture_not_found: "لم يُعثر على المحاضرة أو لم تعد مسجلًا في مقررها.",
  attendance_not_open: "التحضير غير مفتوح لهذه المحاضرة.",
  code_required: "أدخل رمز التحضير.",
  wrong_code: "رمز التحضير غير صحيح. تحقق من الرمز مع الأستاذ.",
  attendance_closed: "انتهى وقت تسجيل الحضور لهذه المحاضرة.",
};

export async function recordAttendance(
  lectureId: number,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data, error } = await getSupabaseClient().rpc(
    "student_lecture_attendance",
    { p_lecture_id: lectureId, p_code: code },
  );

  if (error) {
    return { ok: false, error: "تعذّر تسجيل الحضور. حاول مرة أخرى." };
  }

  const raw = data as { ok?: boolean; error?: string } | null;
  if (raw?.ok === false) {
    const codeValue = String(raw.error ?? "");
    return {
      ok: false,
      error:
        ATTENDANCE_ERRORS[codeValue] ?? "تعذّر تسجيل الحضور. حاول مرة أخرى.",
    };
  }

  return { ok: true };
}
