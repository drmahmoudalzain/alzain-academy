import type { Metadata } from "next";
import { OwnerLibraryPage } from "./owner-library";

export const metadata: Metadata = {
  title: "إدارة المكتبة — أكاديمية آل الزين",
};

export default function OwnerLibraryRoute() {
  return <OwnerLibraryPage />;
}
