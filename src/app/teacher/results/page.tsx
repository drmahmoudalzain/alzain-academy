import type { Metadata } from "next";
import { TeacherResultsPage } from "./teacher-results";

export const metadata: Metadata = {
  title: "نتائج المقررات — أكاديمية آل الزين",
};

export default function TeacherResultsRoute() {
  return <TeacherResultsPage />;
}
