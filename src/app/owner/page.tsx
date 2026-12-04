import type { Metadata } from "next";
import { OwnerDashboard } from "./owner-dashboard";

export const metadata: Metadata = {
  title: "لوحة المالك — أكاديمية آل الزين",
};

export default function OwnerPage() {
  return <OwnerDashboard />;
}
