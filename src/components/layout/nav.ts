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
  | "help"
  | "settings";

export type NavAudience = "bachelor" | "other";

export type NavItem = {
  label: string;
  icon: NavIcon;
  href?: string;
  audience?: NavAudience;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export function normalizePath(path: string) {
  return path.replace(/\/+$/, "") || "/";
}
