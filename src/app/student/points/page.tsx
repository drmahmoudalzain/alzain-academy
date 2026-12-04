import type { Metadata } from "next";
import { StudentPointsPage } from "./student-points";

export const metadata: Metadata = {
  title: "نقاطي — أكاديمية آل الزين",
};

export default function StudentPointsRoute() {
  return <StudentPointsPage />;
}
