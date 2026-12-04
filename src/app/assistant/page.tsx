import type { Metadata } from "next";
import { PortalHome } from "@/components/layout/portal-home";

export const metadata: Metadata = {
  title: "لوحة المساعد الإداري — أكاديمية آل الزين",
};

export default function AssistantPage() {
  return <PortalHome portal="assistant" />;
}
