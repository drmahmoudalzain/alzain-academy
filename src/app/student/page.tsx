import type { Metadata } from "next";
import { StudentDashboardPage } from "./student-dashboard";

export const metadata: Metadata = {
  title: "لوحة الطالب — أكاديمية آل الزين",
};

export default function StudentPage() {
  return <StudentDashboardPage />;
}
