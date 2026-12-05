import type { Metadata } from "next";
import { AcademicOverviewPage } from "./academic-overview";

export const metadata: Metadata = {
  title: "العام الدراسي — أكاديمية آل الزين",
};

export default function OwnerAcademicPage() {
  return <AcademicOverviewPage />;
}
