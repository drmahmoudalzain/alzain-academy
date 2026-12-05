import type { Metadata } from "next";
import { AssessmentEditorPage } from "./assessment-editor-page";

export const metadata: Metadata = {
  title: "تحرير أسئلة التقييم — أكاديمية آل الزين",
};

export default function TeacherAssessmentEditorRoute() {
  return <AssessmentEditorPage />;
}
