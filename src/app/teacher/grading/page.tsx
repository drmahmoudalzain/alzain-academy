import type { Metadata } from "next";
import { TeacherGradingPage } from "./teacher-grading";

export const metadata: Metadata = {
  title: "التصحيح — أكاديمية آل الزين",
};

export default function TeacherGradingRoute() {
  return <TeacherGradingPage />;
}
