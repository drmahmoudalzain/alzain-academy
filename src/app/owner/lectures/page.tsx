import type { Metadata } from "next";
import { LecturesList } from "./lectures-list";

export const metadata: Metadata = {
  title: "المحاضرات — أكاديمية آل الزين",
};

export default function OwnerLecturesPage() {
  return <LecturesList />;
}
