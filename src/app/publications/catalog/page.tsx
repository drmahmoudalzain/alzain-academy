import type { Metadata } from "next";
import { PublicationCatalog } from "./publication-catalog";

export const metadata: Metadata = {
  title: "الكتالوج العلمي — أكاديمية آل الزين",
  description:
    "الأبحاث المنشورة في أكاديمية آل الزين للعلوم القانونية والعدلية: العناوين والملخصات والكلمات المفتاحية.",
};

export default function PublicationCatalogRoute() {
  return <PublicationCatalog />;
}
