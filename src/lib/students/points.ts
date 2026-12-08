import { getSupabaseClient } from "@/lib/supabase";

export type StudentPointTotals = {
  student_id: number;
  total_points: number;
  attendance_points: number;
  interaction_points: number;
  assignment_points: number;
  exam_points: number;
};

export type StudentPointsMap = Map<number, StudentPointTotals>;

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

export async function fetchManagementStudentPoints(): Promise<StudentPointsMap> {
  const { data, error } = await getSupabaseClient().rpc(
    "management_student_points",
  );

  if (error) {
    throw new Error("تعذّر تحميل نقاط الطلاب.");
  }

  const map: StudentPointsMap = new Map();

  for (const row of data ?? []) {
    const studentId = numberValue(row.student_id);
    if (!studentId) continue;
    map.set(studentId, {
      student_id: studentId,
      total_points: numberValue(row.total_points),
      attendance_points: numberValue(row.attendance_points),
      interaction_points: numberValue(row.interaction_points),
      assignment_points: numberValue(row.assignment_points),
      exam_points: numberValue(row.exam_points),
    });
  }

  return map;
}

export function emptyStudentPoints(studentId: number): StudentPointTotals {
  return {
    student_id: studentId,
    total_points: 0,
    attendance_points: 0,
    interaction_points: 0,
    assignment_points: 0,
    exam_points: 0,
  };
}
