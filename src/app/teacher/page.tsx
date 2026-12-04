import type { Metadata } from "next";
import { PortalHome } from "@/components/layout/portal-home";

export const metadata: Metadata = {
  title: "لوحة الأستاذ — أكاديمية آل الزين",
};

export default function TeacherPage() {
  return <PortalHome portal="teacher" />;
}
