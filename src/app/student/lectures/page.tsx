import type { Metadata } from "next";
import { StudentLecturesPage } from "./student-lectures";

export const metadata: Metadata = {
  title: "المحاضرات — أكاديمية آل الزين",
};

export default function StudentLecturesRoute() {
  return <StudentLecturesPage />;
}
