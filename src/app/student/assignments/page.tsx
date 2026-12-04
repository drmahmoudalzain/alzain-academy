import type { Metadata } from "next";
import { StudentAssignmentsPage } from "./student-assignments";

export const metadata: Metadata = {
  title: "الواجبات — أكاديمية آل الزين",
};

export default function StudentAssignmentsRoute() {
  return <StudentAssignmentsPage />;
}
