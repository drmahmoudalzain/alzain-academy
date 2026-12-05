import { getSupabaseClient } from "@/lib/supabase";

export type StudentCourse = {
  id: number;
  title: string;
  code: string;
  track: string | null;
  level: number | null;
};

export type StudentDashboardSummary = {
  coursesCount: number;
  pointsTotal: number;
  upcomingExams: number;
  pendingAssignments: number;
  courses: StudentCourse[];
};

export type StudentLecture = {
  id: number;
  course_title: string | null;
  course_code: string | null;
  teacher: string | null;
  title: string | null;
  scheduled_at: string | null;
  duration_min: number | null;
  lecture_type: string | null;
  attendance_open: boolean;
  attended: boolean;
  status: string;
};

export type StudentLecturesSummary = {
  stats: {
    total: number;
    attended: number;
    upcoming: number;
    missed: number;
  };
  lectures: StudentLecture[];
};

export type StudentPointsSummary = {
  total: number;
  week: number;
  breakdown: {
    attendance: number;
    interaction: number;
    assignment: number;
    exam: number;
  };
  rank: number;
  studentsCount: number;
};

export type StudentDashboardData = {
  dashboard: StudentDashboardSummary;
  lectures: StudentLecturesSummary | null;
  points: StudentPointsSummary | null;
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

function unwrap(data: unknown): Record<string, unknown> {
  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل البيانات."));
  }

  return (raw?.data ?? {}) as Record<string, unknown>;
}

export async function fetchStudentDashboard(): Promise<StudentDashboardData> {
  const supabase = getSupabaseClient();

  const [dashboardResult, lecturesResult, pointsResult] =
    await Promise.allSettled([
      supabase.rpc("student_dashboard"),
      supabase.rpc("student_lectures"),
      supabase.rpc("student_points"),
    ]);

  if (dashboardResult.status === "rejected") {
    throw new Error("تعذّر تحميل لوحة الطالب.");
  }

  const dashboardPayload = unwrap(dashboardResult.value.data);
  const courses = Array.isArray(dashboardPayload.courses)
    ? (dashboardPayload.courses as Array<Record<string, unknown>>)
    : [];

  let lectures: StudentLecturesSummary | null = null;
  if (lecturesResult.status === "fulfilled") {
    try {
      const payload = unwrap(lecturesResult.value.data);
      const stats = (payload.stats ?? {}) as Record<string, unknown>;
      const lectureRows = Array.isArray(payload.lectures)
        ? (payload.lectures as Array<Record<string, unknown>>)
        : [];

      lectures = {
        stats: {
          total: numberValue(stats.total),
          attended: numberValue(stats.attended),
          upcoming: numberValue(stats.upcoming),
          missed: numberValue(stats.missed),
        },
        lectures: lectureRows.map((lecture) => ({
          id: numberValue(lecture.id),
          course_title: textOrNull(lecture.course_title),
          course_code: textOrNull(lecture.course_code),
          teacher: textOrNull(lecture.teacher),
          title: textOrNull(lecture.title),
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
    } catch {
      lectures = null;
    }
  }

  let points: StudentPointsSummary | null = null;
  if (pointsResult.status === "fulfilled") {
    try {
      const payload = unwrap(pointsResult.value.data);
      const breakdown = (payload.breakdown ?? {}) as Record<string, unknown>;

      points = {
        total: numberValue(payload.total),
        week: numberValue(payload.week),
        breakdown: {
          attendance: numberValue(breakdown.attendance),
          interaction: numberValue(breakdown.interaction),
          assignment: numberValue(breakdown.assignment),
          exam: numberValue(breakdown.exam),
        },
        rank: numberValue(payload.rank),
        studentsCount: numberValue(payload.students_count),
      };
    } catch {
      points = null;
    }
  }

  return {
    dashboard: {
      coursesCount: numberValue(dashboardPayload.courses_count),
      pointsTotal: numberValue(dashboardPayload.points_total),
      upcomingExams: numberValue(dashboardPayload.upcoming_exams),
      pendingAssignments: numberValue(dashboardPayload.pending_assignments),
      courses: courses.map((course) => ({
        id: numberValue(course.id),
        title: String(course.title ?? ""),
        code: String(course.code ?? ""),
        track: textOrNull(course.track),
        level: course.level === null ? null : numberValue(course.level),
      })),
    },
    lectures,
    points,
  };
}
