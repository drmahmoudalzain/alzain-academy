import type { NavSection } from "@/components/layout/nav";

export type PortalKey = "owner" | "teacher" | "assistant" | "student";

type PortalConfig = {
  label: string;
  title: string;
  description: string;
  homeHref: string;
  nav: NavSection[];
};

export const PORTALS: Record<PortalKey, PortalConfig> = {
  owner: {
    label: "بوابة المالك",
    title: "لوحة المالك",
    description:
      "إدارة المستخدمين والموظفين والمقررات والمحاضرات والطلاب والتقارير.",
    homeHref: "/owner",
    nav: [
      {
        title: "الرئيسية",
        items: [
          { label: "لوحة التحكم", icon: "home", href: "/owner" },
          { label: "حسابي", icon: "account", href: "/account" },
          { label: "دليل المستخدم", icon: "help", href: "/guide" },
          { label: "المساعد الذكي", icon: "ai", href: "/ai-assistant" },
        ],
      },
      {
        title: "الإدارة",
        items: [
          { label: "المستخدمون", icon: "users", href: "/owner/users" },
          { label: "الموظفون", icon: "users", href: "/owner/staff" },
          { label: "المقررات", icon: "courses", href: "/owner/courses" },
          { label: "المحاضرات", icon: "lectures", href: "/owner/lectures" },
          { label: "الطلاب", icon: "users", href: "/owner/students" },
        ],
      },
      {
        title: "التقييمات",
        items: [
          {
            label: "تحرير الاختبارات",
            icon: "exams",
            href: "/owner/exams",
          },
          {
            label: "الواجبات",
            icon: "assignments",
            href: "/owner/assignments",
          },
          {
            label: "تقرير التقييمات",
            icon: "reports",
            href: "/owner/assessments",
          },
        ],
      },
      {
        title: "الأكاديمية",
        items: [
          { label: "العام الدراسي", icon: "academic", href: "/owner/academic" },
          {
            label: "تسجيل الطلاب",
            icon: "users",
            href: "/owner/enrollments",
          },
          {
            label: "النشر العلمي",
            icon: "publication",
            href: "/publications",
          },
          { label: "المكتبة", icon: "library", href: "/library" },
          { label: "المنتدى", icon: "forum", href: "/forum" },
          {
            label: "إدارة المكتبة",
            icon: "library",
            href: "/owner/library",
          },
          { label: "التقرير الشامل", icon: "reports", href: "/owner/reports" },
          { label: "الأرشيف", icon: "archive", href: "/owner/archive" },
          { label: "الإعدادات", icon: "settings", href: "/owner/settings" },
        ],
      },
    ],
  },
  teacher: {
    label: "بوابة الأساتذة",
    title: "لوحة الأستاذ",
    description:
      "إدارة مقرراتك ومحاضراتك واختباراتك وطلابك ونتائج المقررات.",
    homeHref: "/teacher",
    nav: [
      {
        title: "الرئيسية",
        items: [
          { label: "لوحة التحكم", icon: "home", href: "/teacher" },
          { label: "حسابي", icon: "account", href: "/account" },
          { label: "دليل المستخدم", icon: "help", href: "/guide" },
        ],
      },
      {
        title: "التدريس",
        items: [
          { label: "مقرراتي", icon: "courses", href: "/teacher/courses" },
          { label: "محاضراتي", icon: "lectures", href: "/teacher/lectures" },
          { label: "اختباراتي", icon: "exams", href: "/teacher/exams" },
          {
            label: "الواجبات",
            icon: "assignments",
            href: "/teacher/assessments",
          },
          { label: "التصحيح", icon: "grades", href: "/teacher/grading" },
          { label: "طلابي", icon: "users", href: "/teacher/students" },
          { label: "نتائج المقررات", icon: "results", href: "/teacher/results" },
          {
            label: "النشر العلمي",
            icon: "publication",
            href: "/publications",
          },
          { label: "المكتبة", icon: "library", href: "/library" },
          { label: "المنتدى", icon: "forum", href: "/forum" },
        ],
      },
    ],
  },
  assistant: {
    label: "بوابة المساعد الإداري",
    title: "لوحة المساعد الإداري",
    description: "متابعة الطلاب والمقررات والمحاضرات والإشعارات.",
    homeHref: "/assistant",
    nav: [
      {
        title: "الرئيسية",
        items: [
          { label: "لوحة التحكم", icon: "home", href: "/assistant" },
          { label: "حسابي", icon: "account", href: "/account" },
          { label: "دليل المستخدم", icon: "help", href: "/guide" },
        ],
      },
      {
        title: "العمل اليومي",
        items: [
          { label: "الطلاب", icon: "users" },
          { label: "المقررات", icon: "courses" },
          { label: "المحاضرات", icon: "lectures" },
          { label: "الإشعارات", icon: "notifications", href: "/notifications" },
          { label: "المنتدى", icon: "forum", href: "/forum" },
          { label: "المساعد الذكي", icon: "ai", href: "/ai-assistant" },
        ],
      },
    ],
  },
  student: {
    label: "بوابة الطلاب",
    title: "لوحة الطالب",
    description:
      "متابعة مقرراتك ومحاضراتك واختباراتك وواجباتك ودرجاتك ونقاطك.",
    homeHref: "/student",
    nav: [
      {
        title: "الرئيسية",
        items: [
          { label: "لوحة التحكم", icon: "home", href: "/student" },
          { label: "حسابي", icon: "account", href: "/account" },
          { label: "دليل المستخدم", icon: "help", href: "/guide" },
        ],
      },
      {
        title: "التعلّم",
        items: [
          { label: "مقرراتي", icon: "courses", href: "/student/courses" },
          { label: "المحاضرات", icon: "lectures", href: "/student/lectures" },
          {
            label: "الاختبارات",
            icon: "exams",
            href: "/student/exams",
            audience: "bachelor",
          },
          {
            label: "الواجبات",
            icon: "assignments",
            href: "/student/assignments",
            audience: "other",
          },
        ],
      },
      {
        title: "التحصيل",
        items: [
          { label: "درجاتي", icon: "grades", href: "/student/grades" },
          { label: "نقاطي", icon: "points", href: "/student/points" },
        ],
      },
      {
        title: "الدعم",
        items: [
          { label: "المكتبة", icon: "library", href: "/library" },
          {
            label: "الكتالوج العلمي",
            icon: "publication",
            href: "/publications/catalog",
          },
          { label: "الإشعارات", icon: "notifications", href: "/notifications" },
          { label: "المنتدى", icon: "forum", href: "/forum" },
        ],
      },
    ],
  },
};
