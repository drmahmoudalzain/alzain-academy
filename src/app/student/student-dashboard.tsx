"use client";

import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  Mail,
  Star,
  Video,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { DashboardAction } from "@/components/dashboard/dashboard-action";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import {
  isBachelorTrack,
  isOtherTrack,
  type TrackAudience,
} from "@/lib/auth/track";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import { useStudentDashboard } from "@/lib/student/use-student-dashboard";

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

const TYPE_LABELS: Record<string, string> = {
  direct: "مباشر",
  online: "أونلاين",
  recorded: "مسجل",
};

type QuickAction = {
  label: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  audience?: TrackAudience;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "محاضراتي",
    description: "المحتوى والبث والتسجيل",
    icon: Video,
    href: "/student/lectures",
  },
  {
    label: "الواجبات",
    description: "التسليمات والدرجات",
    icon: ClipboardList,
    href: "/student/assignments",
    audience: "other",
  },
  {
    label: "الاختبارات",
    description: "الاختبارات المتاحة والنتائج",
    icon: FileText,
    href: "/student/exams",
    audience: "bachelor",
  },
  {
    label: "نقاطي",
    description: "الرصيد والتفصيل حسب المقرر",
    icon: Star,
    href: "/student/points",
  },
  {
    label: "درجاتي",
    description: "نتائج المقررات",
    icon: GraduationCap,
    href: "/student/grades",
  },
];

function quickActionsFor(track: string | null | undefined): QuickAction[] {
  return QUICK_ACTIONS.filter((action) => {
    if (!action.audience) return true;
    return action.audience === "bachelor"
      ? isBachelorTrack(track)
      : isOtherTrack(track);
  });
}

export function StudentDashboardPage() {
  const { profile } = useAuth();
  const { status, data, refresh } = useStudentDashboard();
  const loading = status === "loading";
  const firstName = profile?.name?.trim().split(/\s+/)[0] || "طالبنا";
  const isOther = isOtherTrack(profile?.track);
  const quickActions = quickActionsFor(profile?.track);

  const emailPromptKey = profile?.id
    ? `az:email-prompt-dismissed:${profile.id}`
    : null;

  const subscribeEmailPrompt = useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange();
    window.addEventListener("storage", handler);
    window.addEventListener("az-email-prompt-changed", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("az-email-prompt-changed", handler);
    };
  }, []);

  const getEmailPromptSnapshot = useCallback(
    () =>
      emailPromptKey
        ? localStorage.getItem(emailPromptKey) === "1"
        : true,
    [emailPromptKey],
  );

  const emailPromptDismissed = useSyncExternalStore(
    subscribeEmailPrompt,
    getEmailPromptSnapshot,
    () => true,
  );

  const showEmailPrompt = Boolean(
    profile?.id && !profile.email && !emailPromptDismissed,
  );

  function dismissEmailPrompt() {
    if (emailPromptKey) {
      localStorage.setItem(emailPromptKey, "1");
      window.dispatchEvent(new Event("az-email-prompt-changed"));
    }
  }

  const pendingLectures = (data?.lectures?.lectures ?? [])
    .filter(
      (lecture) =>
        lecture.status === "upcoming" || lecture.status === "live",
    )
    .sort((a, b) =>
      String(a.scheduled_at ?? "").localeCompare(
        String(b.scheduled_at ?? ""),
      ),
    )
    .slice(0, 6);

  const intro = data
    ? `لديك ${formatCount(
        data.lectures?.stats.upcoming ?? 0,
      )} محاضرة قادمة، و${formatCount(
        data.dashboard.pendingAssignments,
      )} واجبات معلقة، ورصيدك ${formatCount(
        data.points?.total ?? data.dashboard.pointsTotal,
      )} نقطة.`
    : "جارٍ تحميل ملخصك الدراسي…";

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="student-greeting"
        className="relative overflow-hidden rounded-az-xl border border-az-gold/25 bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-az-lg sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full bg-az-gold/10 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
              بوابة الطالب
            </span>
            <h2
              id="student-greeting"
              className="mt-4 text-2xl font-bold leading-tight sm:text-3xl"
            >
              أهلاً بعودتك، {firstName}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-white/65">
              {intro}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 place-items-center rounded-az-lg border border-az-gold/30 bg-az-gold/10 text-az-gold-light sm:grid"
          >
            <BookOpen className="h-8 w-8" />
          </span>
        </div>
      </section>

      {showEmailPrompt ? (
        <section
          aria-label="إضافة بريد التواصل"
          className="flex flex-wrap items-center justify-between gap-3 rounded-az-md border border-az-gold/30 bg-az-gold/10 px-4 py-3"
        >
          <div className="flex items-start gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold text-az-ink">
                أضف بريد التواصل
              </p>
              <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                اختياري — للتواصل فقط، ولا يُستخدم لتسجيل الدخول.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href="/account"
              className={buttonClass({ variant: "gold", size: "sm" })}
            >
              إضافة البريد
            </Link>
            <Button size="sm" variant="ghost" onClick={dismissEmailPrompt}>
              لاحقًا
            </Button>
          </div>
        </section>
      ) : null}

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل لوحة الطالب"
          description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="إحصاءات لوحة الطالب">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="المقررات المسجلة"
                  value={formatCount(data?.dashboard.coursesCount ?? 0)}
                  icon={BookOpen}
                  tone="navy"
                />
                <StatCard
                  label="إجمالي النقاط"
                  value={formatCount(
                    data?.points?.total ?? data?.dashboard.pointsTotal ?? 0,
                  )}
                  icon={Star}
                  tone="gold"
                />
                <StatCard
                  label="محاضرات قادمة"
                  value={formatCount(data?.lectures?.stats.upcoming ?? 0)}
                  icon={CalendarDays}
                  tone="info"
                />
                <StatCard
                  label="واجبات معلقة"
                  value={formatCount(data?.dashboard.pendingAssignments ?? 0)}
                  icon={ClipboardList}
                  tone="warning"
                />
              </StatGrid>
            )}
          </section>

          <section aria-label="المهمة التالية">
            <DashboardAction
              href={
                pendingLectures.length > 0
                  ? "/student/lectures"
                  : "/student/courses"
              }
              icon={pendingLectures.length > 0 ? Video : BookOpen}
              label={
                pendingLectures.length > 0
                  ? "محاضراتك القادمة"
                  : "استعرض مقرراتك"
              }
              description={
                loading
                  ? "جارٍ تحميل ملخصك الدراسي…"
                  : pendingLectures.length > 0
                    ? `لديك ${formatCount(
                        pendingLectures.length,
                      )} محاضرة قادمة تحتاج متابعة`
                    : "ابدأ من مقرراتك الحالية أو انتظر جدول المحاضرات القادم"
              }
              tone="primary"
              className="lg:max-w-3xl"
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
            <Card>
              <CardHeader>
                <CardTitle>مقرراتي النشطة</CardTitle>
                {data ? (
                  <Pill tone="neutral" size="sm">
                    {formatCount(data.dashboard.courses.length)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : data && data.dashboard.courses.length > 0 ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {data.dashboard.courses.map((course) => (
                      <li
                        key={course.id}
                        className="rounded-az-md border border-az-line bg-az-surface p-3"
                      >
                        <p className="text-sm font-bold text-az-ink">
                          {course.title || "مقرر"}
                        </p>
                        <p
                          lang="en"
                          dir="ltr"
                          className="mt-0.5 text-[11px] font-medium text-az-muted"
                        >
                          {course.code || "—"}
                        </p>
                        <p className="mt-1 text-[11px] text-az-muted">
                          {course.track
                            ? (TRACK_LABELS[course.track] ?? course.track)
                            : "—"}
                          {course.level
                            ? ` · المستوى ${
                                LEVEL_LABELS[course.level] ?? course.level
                              }`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={BookOpen}
                    title="لا توجد مقررات مسجلة"
                    description="تواصل مع إدارة الأكاديمية لتسجيل مقرراتك."
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>نقاطي</CardTitle>
                {data?.points && data.points.rank > 0 ? (
                  <Pill tone="gold" size="sm">
                    المرتبة {formatCount(data.points.rank)} من{" "}
                    {formatCount(data.points.studentsCount)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ) : data?.points ? (
                  <div>
                    <p className="text-3xl font-bold text-az-ink">
                      {formatCount(data.points.total)}
                      <span className="ms-1 text-xs font-medium text-az-muted">
                        نقطة
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-az-muted">
                      هذا الأسبوع: {formatCount(data.points.week)} نقطة
                    </p>

                    <dl className="mt-3 space-y-2 border-t border-az-line pt-3">
                      {!isOther ? (
                        <>
                          <div className="flex items-center justify-between text-xs">
                            <dt className="flex items-center gap-2 text-az-muted">
                              <span className="h-2 w-2 rounded-full bg-az-ok" />
                              الحضور
                            </dt>
                            <dd className="font-semibold text-az-ink">
                              {formatCount(data.points.breakdown.attendance)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <dt className="flex items-center gap-2 text-az-muted">
                              <span className="h-2 w-2 rounded-full bg-az-info" />
                              التفاعل
                            </dt>
                            <dd className="font-semibold text-az-ink">
                              {formatCount(data.points.breakdown.interaction)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <dt className="flex items-center gap-2 text-az-muted">
                              <span className="h-2 w-2 rounded-full bg-az-owner" />
                              الاختبارات
                            </dt>
                            <dd className="font-semibold text-az-ink">
                              {formatCount(data.points.breakdown.exam)}
                            </dd>
                          </div>
                        </>
                      ) : null}
                      <div className="flex items-center justify-between text-xs">
                        <dt className="flex items-center gap-2 text-az-muted">
                          <span className="h-2 w-2 rounded-full bg-az-gold" />
                          الواجبات
                        </dt>
                        <dd className="font-semibold text-az-ink">
                          {formatCount(data.points.breakdown.assignment)}
                        </dd>
                      </div>
                    </dl>
                    {isOther ? (
                      <p className="mt-2 text-[10px] leading-5 text-az-muted">
                        تُحتسب أفضل 10 واجبات لكل مقرر بحد 300 نقطة.
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <EmptyState
                    icon={Star}
                    title="لا توجد نقاط بعد"
                    description={
                      isOther
                        ? "ستظهر نقاطك بعد تسليم واجباتك."
                        : "ستظهر نقاطك بعد الحضور والتفاعل وتسليم الواجبات."
                    }
                  />
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
            <Card>
              <CardHeader>
                <CardTitle>المحاضرات القادمة</CardTitle>
                <Pill tone="info" size="sm">
                  {loading
                    ? "—"
                    : `${formatCount(pendingLectures.length)} قادمة`}
                </Pill>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : pendingLectures.length > 0 ? (
                  <ul className="space-y-2">
                    {pendingLectures.map((lecture) => (
                      <li
                        key={lecture.id}
                        className="flex items-start justify-between gap-3 rounded-az-sm border border-az-line bg-az-subtle p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-az-ink">
                            {lecture.title || "محاضرة"}
                            <Pill
                              tone={
                                lecture.status === "live" ? "success" : "info"
                              }
                              size="sm"
                            >
                              {lecture.status === "live"
                                ? "مباشرة الآن"
                                : (TYPE_LABELS[lecture.lecture_type ?? ""] ??
                                  "محاضرة")}
                            </Pill>
                          </p>
                          <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                            {[lecture.course_code, lecture.course_title]
                              .filter(Boolean)
                              .join(" — ") || "—"}
                            {lecture.teacher ? ` · ${lecture.teacher}` : ""}
                          </p>
                        </div>
                        <p className="shrink-0 text-end text-[11px] leading-5 text-az-muted">
                          {lecture.scheduled_at
                            ? formatAbsoluteTime(lecture.scheduled_at)
                            : "—"}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title="لا توجد محاضرات قادمة"
                    description="ستظهر هنا المحاضرات المجدولة قريبًا."
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>انتقالات سريعة</CardTitle>
                  <p className="mt-1 text-[11px] text-az-muted">
                    مساحاتك الدراسية الأساسية.
                  </p>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <li key={action.label}>
                        {action.href ? (
                          <DashboardAction
                            href={action.href}
                            icon={Icon}
                            label={action.label}
                            description={action.description}
                            tone="quiet"
                          />
                        ) : (
                          <div className="flex min-h-12 items-center gap-3 rounded-az-md border border-dashed border-az-line bg-az-subtle px-3.5 py-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-surface text-az-muted">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-bold text-az-muted">
                                {action.label}
                              </span>
                              <span className="mt-0.5 block text-[11px] leading-5 text-az-muted">
                                {action.description}
                              </span>
                            </span>
                            <Pill tone="neutral" size="sm">
                              قريبًا
                            </Pill>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
