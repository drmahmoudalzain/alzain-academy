import type { Metadata } from "next";
import { SharedPage } from "@/components/layout/shared-page";
import { LibraryPage } from "./library-page";

export const metadata: Metadata = {
  title: "المكتبة — أكاديمية آل الزين",
};

export default function LibraryRoute() {
  return (
    <SharedPage title="المكتبة">
      <LibraryPage />
    </SharedPage>
  );
}
