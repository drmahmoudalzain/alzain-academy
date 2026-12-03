import type { LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};
