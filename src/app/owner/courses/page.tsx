import type { Metadata } from "next";
import { CoursesList } from "./courses-list";

export const metadata: Metadata = {
  title: "المقررات — أكاديمية آل الزين",
};

export default function OwnerCoursesPage() {
  return <CoursesList />;
}
