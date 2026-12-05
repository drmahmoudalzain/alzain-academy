import type { ReactNode } from "react";
import { PortalChrome } from "@/components/layout/portal-chrome";

export default function OwnerLayout({ children }: { children: ReactNode }) {
  return <PortalChrome portal="owner">{children}</PortalChrome>;
}
