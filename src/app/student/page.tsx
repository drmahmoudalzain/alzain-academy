import type { Metadata } from "next";
import { PortalHome } from "@/components/layout/portal-home";

export const metadata: Metadata = {
  title: "لوحة الطالب — أكاديمية آل الزين",
};

export default function StudentPage() {
  return <PortalHome portal="student" />;
}
