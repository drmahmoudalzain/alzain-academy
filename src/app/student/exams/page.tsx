import type { Metadata } from "next";
import { StudentExamsPage } from "./student-exams";

export const metadata: Metadata = {
  title: "الاختبارات — أكاديمية آل الزين",
};

export default function StudentExamsRoute() {
  return <StudentExamsPage />;
}
