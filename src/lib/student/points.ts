import { getSupabaseClient } from "@/lib/supabase";

export type PointsCourse = {
  course_id: number;
  course_title: string;
  course_code: string;
  color: string | null;
  points: number;
};

export type PointsLeaderboardEntry = {
  user_id: number;
  name: string;
  points: number;
  is_me: boolean;
};

export type PointsLedgerEntry = {
  id: number;
  source_type: string;
  source_detail: string | null;
  points: number;
  created_at: string;
  course_title: string | null;
};

export type PointsLecture = {
  lecture_id: number;
  title: string;
  course_id: number;
  course_title: string;
  course_code: string;
  scheduled_at: string | null;
  attendance: number;
  interaction: number;
  exam: number;
  total: number;
};

export type StudentPointsData = {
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
  byCourse: PointsCourse[];
  byLecture: PointsLecture[];
  leaderboard: PointsLeaderboardEntry[];
  ledger: PointsLedgerEntry[];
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

export async function fetchStudentPoints(): Promise<StudentPointsData> {
  const supabase = getSupabaseClient();
  const [result, lectureResult] = await Promise.all([
    supabase.rpc("student_points"),
    supabase.rpc("student_lecture_points"),
  ]);

  const { data, error } = result;

  if (error) {
    throw new Error("تعذّر تحميل النقاط.");
  }

  const raw = data as {
    ok?: boolean;
    error?: string;
    data?: Record<string, unknown>;
  } | null;

  if (raw?.ok === false) {
    throw new Error(String(raw.error || "تعذّر تحميل النقاط."));
  }

  const payload = (raw?.data ?? {}) as Record<string, unknown>;
  const breakdown = (payload.breakdown ?? {}) as Record<string, unknown>;
  const byCourse = Array.isArray(payload.by_course)
    ? (payload.by_course as Array<Record<string, unknown>>)
    : [];
  const leaderboard = Array.isArray(payload.leaderboard)
    ? (payload.leaderboard as Array<Record<string, unknown>>)
    : [];
  const ledger = Array.isArray(payload.ledger)
    ? (payload.ledger as Array<Record<string, unknown>>)
    : [];

  const lectureRaw = lectureResult.data as {
    ok?: boolean;
    data?: { lectures?: Array<Record<string, unknown>> };
  } | null;
  const lectures =
    lectureRaw?.ok === true && Array.isArray(lectureRaw.data?.lectures)
      ? lectureRaw.data.lectures
      : [];

  return {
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
    byCourse: byCourse.map((course) => ({
      course_id: numberValue(course.course_id),
      course_title: String(course.course_title ?? ""),
      course_code: String(course.course_code ?? ""),
      color: textOrNull(course.color),
      points: numberValue(course.points),
    })),
    byLecture: lectures.map((lecture) => ({
      lecture_id: numberValue(lecture.lecture_id),
      title: String(lecture.title ?? ""),
      course_id: numberValue(lecture.course_id),
      course_title: String(lecture.course_title ?? ""),
      course_code: String(lecture.course_code ?? ""),
      scheduled_at: textOrNull(lecture.scheduled_at),
      attendance: numberValue(lecture.attendance_points),
      interaction: numberValue(lecture.interaction_points),
      exam: numberValue(lecture.exam_points),
      total: numberValue(lecture.total_points),
    })),
    leaderboard: leaderboard.map((entry) => ({
      user_id: numberValue(entry.user_id),
      name: String(entry.name ?? ""),
      points: numberValue(entry.points),
      is_me: entry.is_me === true,
    })),
    ledger: ledger.map((entry) => ({
      id: numberValue(entry.id),
      source_type: String(entry.source_type ?? "interaction"),
      source_detail: textOrNull(entry.source_detail),
      points: numberValue(entry.points),
      created_at: String(entry.created_at ?? ""),
      course_title: textOrNull(entry.course_title),
    })),
  };
}
