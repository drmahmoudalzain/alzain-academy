import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { PublicationsPage } from "./publications-page";

export const metadata: Metadata = {
  title: "النشر العلمي — أكاديمية آل الزين",
};

export default function PublicationsRoute() {
  return (
    <SharedPage title="النشر العلمي">
      <PublicationsPage />
    </SharedPage>
  );
}
