import {
  BookOpen,
  FileBarChart,
  LayoutDashboard,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { NavIcon } from "./nav";

export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: LayoutDashboard,
  users: Users,
  courses: BookOpen,
  lectures: Video,
  reports: FileBarChart,
};
