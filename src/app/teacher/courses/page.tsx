import type { Metadata } from "next";
import { TeacherCoursesPage } from "./teacher-courses";

export const metadata: Metadata = {
  title: "مقرراتي — أكاديمية آل الزين",
};

export default function TeacherCoursesRoute() {
  return <TeacherCoursesPage />;
}
