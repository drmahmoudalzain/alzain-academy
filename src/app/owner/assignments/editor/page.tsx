import type { Metadata } from "next";
import { AssessmentEditorPage } from "@/app/teacher/assessments/assessment-editor-page";

export const metadata: Metadata = {
  title: "تحرير أسئلة الواجب — أكاديمية آل الزين",
};

export default function OwnerAssignmentEditorRoute() {
  return <AssessmentEditorPage portal="owner" />;
}
