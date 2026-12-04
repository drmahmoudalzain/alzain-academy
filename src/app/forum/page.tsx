import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { ForumPage } from "./forum-page";

export const metadata: Metadata = {
  title: "المنتدى — أكاديمية آل الزين",
};

export default function ForumRoute() {
  return (
    <SharedPage title="المنتدى">
      <ForumPage />
    </SharedPage>
  );
}
