import { getSupabaseClient } from "@/lib/supabase";
import {
  emptyStudentPoints,
  fetchManagementStudentPoints,
  type StudentPointTotals,
} from "@/lib/students/points";

export type TeacherStudentCourse = {
  course_id: number;
  course_code: string | null;
  course_title: string | null;
  status: string;
  enrolled_at: string | null;
};

export type TeacherStudent = {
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
  courses: TeacherStudentCourse[];
  points: StudentPointTotals;
};

export type TeacherStudentsData = {
  students: TeacherStudent[];
  courses: Array<{ id: number; code: string; title: string }>;
  activeEnrollments: number;
};

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchTeacherStudents(): Promise<TeacherStudentsData> {
  const supabase = getSupabaseClient();

  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, code, title")
    .order("code");

  if (coursesError) {
    throw new Error("تعذّر تحميل مقرراتك.");
  }

  const courseList = courses ?? [];
  const courseIds = courseList.map((course) => course.id);

  if (courseIds.length === 0) {
    return { students: [], courses: courseList, activeEnrollments: 0 };
  }

  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select("course_id, student_id, status, created_at")
    .in("course_id", courseIds)
    .order("created_at", { ascending: false });

  if (enrollmentsError) {
    throw new Error("تعذّر تحميل تسجيلات الطلاب.");
  }

  const enrollmentList = enrollments ?? [];
  const studentIds = [...new Set(enrollmentList.map((item) => item.student_id))];
  const courseMap = new Map(
    courseList.map((course) => [course.id, course]),
  );

  const { data: users, error: usersError } = await supabase
    .from("users")
    .select(
      "id, name, email, phone, platform_id, university_id, track, level, gender, is_active, academic_status",
    )
    .in("id", studentIds);

  if (usersError) {
    throw new Error("تعذّر تحميل بيانات الطلاب.");
  }

  const pointsMap = await fetchManagementStudentPoints();

  const userMap = new Map((users ?? []).map((user) => [user.id, user]));
  const studentMap = new Map<number, TeacherStudent>();

  for (const enrollment of enrollmentList) {
    const user = userMap.get(enrollment.student_id);
    if (!user) continue;

    const existing = studentMap.get(user.id);
    const student: TeacherStudent =
      existing ?? {
        id: user.id,
        name: user.name,
        email: textOrNull(user.email),
        phone: textOrNull(user.phone),
        platform_id: textOrNull(user.platform_id),
        university_id: textOrNull(user.university_id),
        track: textOrNull(user.track),
        level: user.level === null ? null : Number(user.level),
        gender: textOrNull(user.gender),
        is_active: user.is_active === true,
        academic_status: String(user.academic_status ?? "active"),
        courses: [],
        points: pointsMap.get(user.id) ?? emptyStudentPoints(user.id),
      };

    if (
      !student.courses.some(
        (course) => course.course_id === enrollment.course_id,
      )
    ) {
      const course = courseMap.get(enrollment.course_id);
      student.courses.push({
        course_id: enrollment.course_id,
        course_code: course?.code ?? null,
        course_title: course?.title ?? null,
        status: enrollment.status,
        enrolled_at: enrollment.created_at ?? null,
      });
    }

    studentMap.set(user.id, student);
  }

  const students = [...studentMap.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "ar"),
  );

  const activeEnrollments = students.reduce(
    (sum, student) =>
      sum +
      student.courses.filter((course) => course.status === "active").length,
    0,
  );

  return { students, courses: courseList, activeEnrollments };
}
