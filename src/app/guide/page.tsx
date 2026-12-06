import type { Metadata } from "next";
import { GuidePage } from "./guide-page";

export const metadata: Metadata = {
  title: "دليل المستخدم — أكاديمية آل الزين",
  description:
    "دليل استخدام منصة أكاديمية آل الزين: البوابات، الدخول، الصلاحيات، التقييمات، المكتبة والنشر العلمي.",
};

export default function GuideRoute() {
  return <GuidePage />;
}
