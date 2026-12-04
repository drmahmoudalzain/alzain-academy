import type { Metadata } from "next";
import { ArchivePage } from "./archive-page";

export const metadata: Metadata = {
  title: "الأرشيف — أكاديمية آل الزين",
};

export default function OwnerArchivePage() {
  return <ArchivePage />;
}
