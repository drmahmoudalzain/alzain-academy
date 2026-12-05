import type { Metadata } from "next";
import { AssessmentEditorPage } from "@/app/teacher/assessments/assessment-editor-page";

export const metadata: Metadata = {
  title: "تحرير أسئلة الاختبار — أكاديمية آل الزين",
};

export default function OwnerExamQuestionsRoute() {
  return <AssessmentEditorPage portal="owner" />;
}
