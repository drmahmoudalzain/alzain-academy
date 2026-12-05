import type { Metadata } from "next";
import { TeacherAssessmentsPage } from "@/app/teacher/exams/teacher-assessments";

export const metadata: Metadata = {
  title: "تحرير الاختبارات — أكاديمية آل الزين",
};

export default function OwnerExamsRoute() {
  return (
    <TeacherAssessmentsPage
      ownerView
      editorBasePath="/owner/exams/questions"
    />
  );
}
