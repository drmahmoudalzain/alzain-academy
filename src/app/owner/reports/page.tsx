import type { Metadata } from "next";
import { FullReport } from "./full-report";

export const metadata: Metadata = {
  title: "التقرير الشامل — أكاديمية آل الزين",
};

export default function OwnerReportsPage() {
  return <FullReport />;
}
