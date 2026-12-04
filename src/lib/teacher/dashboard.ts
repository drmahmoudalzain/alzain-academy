import { getSupabaseClient } from "@/lib/supabase";

export type TeacherCourse = {
  id: number;
  code: string;
  title: string;
  archived: boolean;
  students: number;
  lectures: number;
  exams: number;
  pending: number;
};

export type TeacherSubmission = {
  id: number;
  assignment_title: string | null;
  course_code: string | null;
  course_title: string | null;
  student_name: string | null;
  student_platform_id: string | null;
  submitted_at: string | null;
};

export type TeacherScheduleItem = {
  kind: string;
  id: number;
  title: string | null;
  at: string | null;
  course_code: string | null;
  course_title: string | null;
  status: string | null;
};

export type TeacherDashboard = {
  activeCourses: number;
  students: number;
  lectures: number;
  exams: number;
  pendingGrading: number;
  todayLectures: number;
  upcomingExams: number;
  courses: TeacherCourse[];
  submissions: TeacherSubmission[];
  schedule: TeacherScheduleItem[];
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

export async function fetchTeacherDashboard(): Promise<TeacherDashboard> {
  const { data, error } = await getSupabaseClient().rpc("teacher_dashboard");

  if (error) {
    throw new Error("تعذّر تحميل لوحة الأستاذ.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل لوحة الأستاذ."));
  }

  const dashboard = (raw?.data ?? {}) as Record<string, unknown>;
  const courses = Array.isArray(dashboard.courses)
    ? (dashboard.courses as Array<Record<string, unknown>>)
    : [];
  const submissions = Array.isArray(dashboard.submissions)
    ? (dashboard.submissions as Array<Record<string, unknown>>)
    : [];
  const schedule = Array.isArray(dashboard.schedule)
    ? (dashboard.schedule as Array<Record<string, unknown>>)
    : [];

  return {
    activeCourses: numberValue(dashboard.active_courses),
    students: numberValue(dashboard.students),
    lectures: numberValue(dashboard.lectures),
    exams: numberValue(dashboard.exams),
    pendingGrading: numberValue(dashboard.pending_grading),
    todayLectures: numberValue(dashboard.today_lectures),
    upcomingExams: numberValue(dashboard.upcoming_exams),
    courses: courses.map((course) => ({
      id: numberValue(course.id),
      code: String(course.code ?? ""),
      title: String(course.title ?? ""),
      archived: course.archived === true,
      students: numberValue(course.students),
      lectures: numberValue(course.lectures),
      exams: numberValue(course.exams),
      pending: numberValue(course.pending),
    })),
    submissions: submissions.map((submission) => ({
      id: numberValue(submission.id),
      assignment_title: textOrNull(submission.assignment_title),
      course_code: textOrNull(submission.course_code),
      course_title: textOrNull(submission.course_title),
      student_name: textOrNull(submission.student_name),
      student_platform_id: textOrNull(submission.student_platform_id),
      submitted_at: textOrNull(submission.submitted_at),
    })),
    schedule: schedule.map((item) => ({
      kind: String(item.kind ?? "lecture"),
      id: numberValue(item.id),
      title: textOrNull(item.title),
      at: textOrNull(item.at),
      course_code: textOrNull(item.course_code),
      course_title: textOrNull(item.course_title),
      status: textOrNull(item.status),
    })),
  };
}
