import type { Metadata } from "next";
import { StudentCoursesPage } from "./student-courses";

export const metadata: Metadata = {
  title: "مقرراتي — أكاديمية آل الزين",
};

export default function StudentCoursesRoute() {
  return <StudentCoursesPage />;
}
