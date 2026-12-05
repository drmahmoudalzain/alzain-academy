import type { Metadata } from "next";
import { AssignmentAuthoringPage } from "@/app/teacher/assessments/assignment-authoring";

export const metadata: Metadata = {
  title: "الواجبات — أكاديمية آل الزين",
};

export default function OwnerAssignmentsRoute() {
  return <AssignmentAuthoringPage editorBasePath="/owner/assignments/editor" />;
}
