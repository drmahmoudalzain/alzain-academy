import type { ReactNode } from "react";
import { PortalChrome } from "@/components/layout/portal-chrome";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <PortalChrome portal="teacher">{children}</PortalChrome>;
}
