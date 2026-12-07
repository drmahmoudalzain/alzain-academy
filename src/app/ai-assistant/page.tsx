import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { AiAssistantPage } from "./ai-assistant-page";

export const metadata: Metadata = {
  title: "المساعد الذكي — أكاديمية آل الزين",
};

export default function AiAssistantRoute() {
  return (
    <SharedPage
      title="المساعد الذكي"
      subtitle="مساعدة أكاديمية وقانونية فورية"
      allowedPortals={["owner", "assistant"]}
    >
      <AiAssistantPage />
    </SharedPage>
  );
}
