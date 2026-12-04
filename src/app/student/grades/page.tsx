import type { Metadata } from "next";
import { StudentGradesPage } from "./student-grades";

export const metadata: Metadata = {
  title: "الدرجات — أكاديمية آل الزين",
};

export default function StudentGradesRoute() {
  return <StudentGradesPage />;
}
