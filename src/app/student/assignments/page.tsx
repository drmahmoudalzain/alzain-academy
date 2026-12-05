import type { Metadata } from "next";
import { TrackGuard } from "@/components/auth/track-guard";
import { StudentAssignmentsPage } from "./student-assignments";

export const metadata: Metadata = {
  title: "الواجبات — أكاديمية آل الزين",
};

export default function StudentAssignmentsRoute() {
  return (
    <TrackGuard audience="other">
      <StudentAssignmentsPage />
    </TrackGuard>
  );
}
