import { getSupabaseClient } from "@/lib/supabase";
import {
  emptyStudentPoints,
  fetchManagementStudentPoints,
  type StudentPointTotals,
} from "@/lib/students/points";

export type OwnerStudent = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  platform_id: string | null;
  university_id: string | null;
  track: string | null;
  level: number | null;
  gender: string | null;
  is_active: boolean;
  academic_status: string;
  created_at: string;
  points: StudentPointTotals;
};

export type OwnerStudentCourse = {
  id: number;
  code: string;
  title: string;
  archived: boolean;
  track: string | null;
  level: number | null;
};

export type StudentEnrollment = {
  course_id: number;
  status: string;
  course_code: string | null;
  course_title: string | null;
};

export type OwnerStudentsData = {
  students: OwnerStudent[];
  courses: OwnerStudentCourse[];
};

const STUDENT_FIELDS =
  "id, name, email, phone, platform_id, university_id, track, level, gender, is_active, academic_status, created_at";

export async function fetchOwnerStudents(): Promise<OwnerStudentsData> {
  const supabase = getSupabaseClient();

  const [studentsResult, coursesResult, pointsResult] = await Promise.all([
    supabase
      .from("users")
      .select(STUDENT_FIELDS)
      .eq("role", "student")
      .order("name"),
    supabase
      .from("courses")
      .select("id, code, title, archived, track, level")
      .order("code"),
    fetchManagementStudentPoints(),
  ]);

  if (studentsResult.error) {
    throw new Error("تعذّر تحميل الطلاب.");
  }

  return {
    students: (studentsResult.data ?? []).map((student) => ({
      ...student,
      points: pointsResult.get(student.id) ?? emptyStudentPoints(student.id),
    })),
    courses: coursesResult.data ?? [],
  };
}

export async function fetchStudentEnrollments(
  studentId: number,
): Promise<StudentEnrollment[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id, status")
    .eq("student_id", studentId)
    .order("course_id");

  if (error) {
    throw new Error("تعذّر تحميل تسجيلات الطالب.");
  }

  const enrollments = data ?? [];
  const courseIds = [...new Set(enrollments.map((item) => item.course_id))];

  if (courseIds.length === 0) {
    return [];
  }

  const { data: courses } = await supabase
    .from("courses")
    .select("id, code, title")
    .in("id", courseIds);

  const courseMap = new Map(
    (courses ?? []).map((course) => [course.id, course]),
  );

  return enrollments.map((enrollment) => {
    const course = courseMap.get(enrollment.course_id);
    return {
      course_id: enrollment.course_id,
      status: enrollment.status,
      course_code: course?.code ?? null,
      course_title: course?.title ?? null,
    };
  });
}
