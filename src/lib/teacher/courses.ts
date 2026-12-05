import { getSupabaseClient } from "@/lib/supabase";

export type TeacherCourseItem = {
  id: number;
  code: string;
  title: string;
  description: string | null;
  track: string | null;
  level: number | null;
  archived: boolean;
  created_at: string | null;
  students: number;
  lectures: number;
  exams: number;
  assignments: number;
  pending: number;
};

export type TeacherCoursesStats = {
  total: number;
  active: number;
  archived: number;
  students: number;
};

export type TeacherCoursesData = {
  stats: TeacherCoursesStats;
  courses: TeacherCourseItem[];
};

export type CourseRosterStudent = {
  id: number;
  name: string;
  platform_id: string | null;
  university_id: string | null;
  email: string | null;
  status: string;
  attendance_pct: number;
  exam_pct: number;
  assignment_pct: number;
  final_pct: number;
  letter: string;
  points: number;
};

export type CourseRosterData = {
  stats: {
    students: number;
    lectures: number;
    exams: number;
    assignments: number;
    average: number;
  };
  students: CourseRosterStudent[];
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

export async function fetchTeacherCourses(): Promise<TeacherCoursesData> {
  const { data, error } = await getSupabaseClient().rpc("teacher_courses");

  if (error) {
    throw new Error("تعذّر تحميل مقرراتك.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل مقرراتك."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(payload.courses)
    ? (payload.courses as Array<Record<string, unknown>>)
    : [];

  return {
    stats: {
      total: numberValue(payload.total),
      active: numberValue(payload.active),
      archived: numberValue(payload.archived),
      students: numberValue(payload.students),
    },
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      code: String(course.code ?? ""),
      title: String(course.title ?? ""),
      description: textOrNull(course.description),
      track: textOrNull(course.track),
      level: course.level === null ? null : numberValue(course.level),
      archived: course.archived === true,
      created_at: textOrNull(course.created_at),
      students: numberValue(course.students),
      lectures: numberValue(course.lectures),
      exams: numberValue(course.exams),
      assignments: numberValue(course.assignments),
      pending: numberValue(course.pending),
    })),
  };
}

export async function fetchCourseRoster(
  courseId: number,
): Promise<CourseRosterData> {
  const { data, error } = await getSupabaseClient().rpc(
    "teacher_course_detail",
    { p_course_id: courseId },
  );

  if (error) {
    throw new Error("تعذّر تحميل طلاب المقرر.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل طلاب المقرر."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const stats = (payload.stats ?? {}) as Record<string, unknown>;
  const students = Array.isArray(payload.students)
    ? (payload.students as Array<Record<string, unknown>>)
    : [];

  return {
    stats: {
      students: numberValue(stats.students),
      lectures: numberValue(stats.lectures),
      exams: numberValue(stats.exams),
      assignments: numberValue(stats.assignments),
      average: numberValue(stats.average),
    },
    students: students.map((student) => ({
      id: numberValue(student.id),
      name: String(student.name ?? ""),
      platform_id: textOrNull(student.platform_id),
      university_id: textOrNull(student.university_id),
      email: textOrNull(student.email),
      status: String(student.status ?? "active"),
      attendance_pct: numberValue(student.attendance_pct),
      exam_pct: numberValue(student.exam_pct),
      assignment_pct: numberValue(student.assignment_pct),
      final_pct: numberValue(student.final_pct),
      letter: String(student.letter ?? "—"),
      points: numberValue(student.points),
    })),
  };
}
