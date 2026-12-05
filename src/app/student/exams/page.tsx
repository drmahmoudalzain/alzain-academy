import type { Metadata } from "next";
import { TrackGuard } from "@/components/auth/track-guard";
import { StudentExamsPage } from "./student-exams";

export const metadata: Metadata = {
  title: "الاختبارات — أكاديمية آل الزين",
};

export default function StudentExamsRoute() {
  return (
    <TrackGuard audience="bachelor">
      <StudentExamsPage />
    </TrackGuard>
  );
}
