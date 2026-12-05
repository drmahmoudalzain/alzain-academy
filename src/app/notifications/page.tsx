import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { NotificationsPage } from "./notifications-page";

export const metadata: Metadata = {
  title: "الإشعارات — أكاديمية آل الزين",
};

export default function NotificationsRoute() {
  return (
    <SharedPage title="الإشعارات">
      <NotificationsPage />
    </SharedPage>
  );
}
