import type { Metadata } from "next";
import { OwnerAssessmentsPage } from "./owner-assessments";

export const metadata: Metadata = {
  title: "تقييمات المنصة — أكاديمية آل الزين",
};

export default function OwnerAssessmentsRoute() {
  return <OwnerAssessmentsPage />;
}
