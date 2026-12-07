import type { Metadata } from "next";
import { EnrollmentWorkspace } from "./enrollment-workspace";

export const metadata: Metadata = {
  title: "تسجيل الطلاب — أكاديمية آل الزين",
};

export default function OwnerEnrollmentsPage() {
  return <EnrollmentWorkspace />;
}
