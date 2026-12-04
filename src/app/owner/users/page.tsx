import type { Metadata } from "next";
import { UsersList } from "./users-list";

export const metadata: Metadata = {
  title: "المستخدمون — أكاديمية آل الزين",
};

export default function OwnerUsersPage() {
  return <UsersList />;
}
