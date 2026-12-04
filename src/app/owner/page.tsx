import type { Metadata } from "next";
import { PortalHome } from "@/components/layout/portal-home";
import { OwnerSummary } from "./owner-summary";

export const metadata: Metadata = {
  title: "لوحة المالك — أكاديمية آل الزين",
};

export default function OwnerPage() {
  return (
    <PortalHome portal="owner">
      <OwnerSummary />
    </PortalHome>
  );
}
