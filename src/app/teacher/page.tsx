import type { Metadata } from "next";
import { TeacherDashboardPage } from "./teacher-dashboard";

export const metadata: Metadata = {
  title: "لوحة الأستاذ — أكاديمية آل الزين",
};

export default function TeacherPage() {
  return <TeacherDashboardPage />;
}
