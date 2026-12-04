import type { ReactNode } from "react";
import { PortalChrome } from "@/components/layout/portal-chrome";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return <PortalChrome portal="student">{children}</PortalChrome>;
}
