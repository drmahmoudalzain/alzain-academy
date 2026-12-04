import type { Metadata } from "next";
import { TeacherAssessmentsPage } from "./teacher-assessments";

export const metadata: Metadata = {
  title: "اختباراتي — أكاديمية آل الزين",
};

export default function TeacherAssessmentsRoute() {
  return <TeacherAssessmentsPage />;
}
