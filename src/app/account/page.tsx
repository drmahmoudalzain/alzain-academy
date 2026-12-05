import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { AccountPage } from "./account-page";

export const metadata: Metadata = {
  title: "حسابي — أكاديمية آل الزين",
};

export default function AccountRoute() {
  return (
    <SharedPage title="حسابي" subtitle="بيانات الحساب والأمان">
      <AccountPage />
    </SharedPage>
  );
}
