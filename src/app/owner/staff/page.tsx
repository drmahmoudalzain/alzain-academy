import type { Metadata } from "next";
import { StaffList } from "./staff-list";

export const metadata: Metadata = {
  title: "الموظفون — أكاديمية آل الزين",
};

export default function OwnerStaffPage() {
  return <StaffList />;
}
