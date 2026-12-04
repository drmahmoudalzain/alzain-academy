import type { Metadata } from "next";
import { SettingsPage } from "./settings-page";

export const metadata: Metadata = {
  title: "الإعدادات — أكاديمية آل الزين",
};

export default function OwnerSettingsPage() {
  return <SettingsPage />;
}
