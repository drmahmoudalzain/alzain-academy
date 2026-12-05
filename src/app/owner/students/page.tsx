import type { Metadata } from "next";
import { StudentsList } from "./students-list";

export const metadata: Metadata = {
  title: "الطلاب — أكاديمية آل الزين",
};

export default function OwnerStudentsPage() {
  return <StudentsList />;
}
