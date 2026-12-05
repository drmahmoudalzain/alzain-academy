import type { Metadata } from "next";
import { TeacherStudentsPage } from "./teacher-students";

export const metadata: Metadata = {
  title: "طلابي — أكاديمية آل الزين",
};

export default function TeacherStudentsRoute() {
  return <TeacherStudentsPage />;
}
