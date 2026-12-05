import type { Metadata } from "next";
import { TeacherLecturesPage } from "./teacher-lectures";

export const metadata: Metadata = {
  title: "محاضراتي — أكاديمية آل الزين",
};

export default function TeacherLecturesRoute() {
  return <TeacherLecturesPage />;
}
