import type { ReactNode } from "react";
import { PortalChrome } from "@/components/layout/portal-chrome";

export default function AssistantLayout({ children }: { children: ReactNode }) {
  return <PortalChrome portal="assistant">{children}</PortalChrome>;
}
