export type NavIcon =
  | "home"
  | "users"
  | "courses"
  | "lectures"
  | "reports"
  | "exams"
  | "assignments"
  | "grades"
  | "points"
  | "library"
  | "notifications"
  | "forum"
  | "ai"
  | "results"
  | "academic"
  | "archive"
  | "publication"
  | "account"
  | "settings";

export type NavItem = {
  label: string;
  icon: NavIcon;
  href?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export function normalizePath(path: string) {
  return path.replace(/\/+$/, "") || "/";
}
