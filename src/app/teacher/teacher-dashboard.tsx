"use client";

import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  Plus,
  Users,
  Video,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import { useTeacherDashboard } from "@/lib/teacher/use-teacher-dashboard";

const QUICK_ACTIONS = [
  { label: "إضافة محاضرة", icon: Plus, href: "/teacher/lectures" },
  { label: "مقرراتي", icon: BookOpen, href: "/teacher/courses" },
  { label: "تحرير الاختبارات", icon: FileText, href: "/teacher/exams" },
  { label: "الواجبات", icon: ClipboardList, href: "/teacher/assessments" },
  { label: "طلابي", icon: Users, href: "/teacher/students" },
];

export function TeacherDashboardPage() {
  const { profile } = useAuth();
  const { status, data, refresh } = useTeacherDashboard();
  const loading = status === "loading";
  const firstName = profile?.name?.trim().split(/\s+/)[0] || "أستاذي";

  const intro = data
    ? data.pendingGrading > 0
      ? `لديك ${formatCount(data.pendingGrading)} تسليمًا بانتظار التصحيح، و${formatCount(
          data.todayLectures,
        )} محاضرة اليوم، و${formatCount(
          data.upcomingExams,
        )} اختبارًا خلال 24 ساعة.`
      : `لا تسليمات بانتظار التصحيح حاليًا. لديك ${formatCount(
          data.activeCourses,
        )} مقررات نشطة و${formatCount(data.todayLectures)} محاضرة اليوم.`
    : "جارٍ تحميل ملخص يومك…";

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="teacher-greeting"
        className="relative overflow-hidden rounded-az-xl border border-az-gold/25 bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-az-lg sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full bg-az-gold/10 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
              بوابة الأستاذ
            </span>
            <h2
              id="teacher-greeting"
              className="mt-4 text-2xl font-bold leading-tight sm:text-3xl"
            >
              أهلاً بك، {firstName}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-white/65">
              {intro}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 place-items-center rounded-az-lg border border-az-gold/30 bg-az-gold/10 text-az-gold-light sm:grid"
          >
            <CalendarDays className="h-8 w-8" />
          </span>
        </div>
      </section>

      <section
        aria-label="الاختبارات والواجبات"
        className="grid gap-3 sm:grid-cols-2"
      >
        <Link
          href="/teacher/exams"
          className="flex items-center gap-3 rounded-az-lg border border-az-gold/30 bg-az-gold/5 px-4 py-3 transition-colors hover:border-az-gold/60 hover:bg-az-gold/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-az-ink">
              تحرير الاختبارات
            </span>
            <span className="mt-0.5 block text-[11px] text-az-muted">
              إنشاء اختبار، إعداداته، وأسئلته
            </span>
          </span>
        </Link>

        <Link
          href="/teacher/assessments"
          className="flex items-center gap-3 rounded-az-lg border border-az-gold/30 bg-az-gold/5 px-4 py-3 transition-colors hover:border-az-gold/60 hover:bg-az-gold/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-az-ink">
              الواجبات
            </span>
            <span className="mt-0.5 block text-[11px] text-az-muted">
              تأليف واجبات المسارات الأخرى 10/300
            </span>
          </span>
        </Link>
      </section>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل لوحة الأستاذ"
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
          <section aria-label="إحصاءات لوحة الأستاذ">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="مقررات نشطة"
                  value={formatCount(data?.activeCourses ?? 0)}
                  icon={BookOpen}
                  tone="navy"
                />
                <StatCard
                  label="طلاب مسجلون"
                  value={formatCount(data?.students ?? 0)}
                  icon={Users}
                  tone="gold"
                />
                <StatCard
                  label="محاضرات"
                  value={formatCount(data?.lectures ?? 0)}
                  icon={Video}
                  tone="info"
                />
                <StatCard
                  label="بانتظار التصحيح"
                  value={formatCount(data?.pendingGrading ?? 0)}
                  hint="تسليمات غير مصححة"
                  icon={FileText}
                  tone={
                    (data?.pendingGrading ?? 0) > 0 ? "danger" : "success"
                  }
                />
              </StatGrid>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
            <Card>
              <CardHeader>
                <CardTitle>مقرراتي</CardTitle>
                {data ? (
                  <Pill tone="neutral" size="sm">
                    {formatCount(data.courses.length)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : data && data.courses.length > 0 ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {data.courses.map((course) => (
                      <li
                        key={course.id}
                        className="rounded-az-md border border-az-line bg-az-surface p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-az-ink">
                              {course.title || "مقرر"}
                            </p>
                            <p
                              lang="en"
                              dir="ltr"
                              className="mt-0.5 text-[11px] font-medium text-az-muted"
                            >
                              {course.code || "—"}
                            </p>
                          </div>
                          <Pill
                            tone={course.archived ? "neutral" : "success"}
                            size="sm"
                            dot
                          >
                            {course.archived ? "مؤرشف" : "نشط"}
                          </Pill>
                        </div>
                        <p className="mt-2 text-[11px] leading-5 text-az-muted">
                          {formatCount(course.students)} طالب ·{" "}
                          {formatCount(course.lectures)} محاضرة ·{" "}
                          {formatCount(course.exams)} اختبار
                          {course.pending > 0
                            ? ` · ${formatCount(course.pending)} بانتظار التصحيح`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={BookOpen}
                    title="لا توجد مقررات بعد"
                    description="تُنشأ المقررات من بوابة الإدارة."
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>بانتظار التصحيح</CardTitle>
                {data ? (
                  <Pill
                    tone={data.pendingGrading > 0 ? "warning" : "success"}
                    size="sm"
                  >
                    {formatCount(data.pendingGrading)}
                  </Pill>
                ) : null}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : data && data.submissions.length > 0 ? (
                  <ul className="space-y-2">
                    {data.submissions.map((submission) => (
                      <li
                        key={submission.id}
                        className="rounded-az-sm border border-az-line bg-az-subtle p-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-dark">
                            <FileText
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-az-ink">
                              {submission.student_name || "طالب"} —{" "}
                              {submission.assignment_title || "واجب"}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                              {[submission.course_code, submission.course_title]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                              {submission.submitted_at
                                ? ` · ${formatAbsoluteTime(
                                    submission.submitted_at,
                                  )}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={FileText}
                    title="كل شيء مُصحَّح"
                    description="لا توجد تسليمات بانتظار التصحيح حاليًا."
                  />
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
            <Card>
              <CardHeader>
                <CardTitle>جدول الأيام القادمة</CardTitle>
                <Pill tone="info" size="sm">
                  خلال 7 أيام
                </Pill>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : data && data.schedule.length > 0 ? (
                  <ul className="space-y-2">
                    {data.schedule.map((item, index) => {
                      const isExam = item.kind === "exam";
                      return (
                        <li
                          key={`${item.kind}-${item.id}-${index}`}
                          className="flex items-start justify-between gap-3 rounded-az-sm border border-az-line bg-az-subtle p-2.5"
                        >
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-az-ink">
                              {item.title || (isExam ? "اختبار" : "محاضرة")}
                              <Pill
                                tone={isExam ? "gold" : "info"}
                                size="sm"
                              >
                                {isExam ? "اختبار" : "محاضرة"}
                              </Pill>
                            </p>
                            <p className="mt-0.5 text-[11px] leading-5 text-az-muted">
                              {[item.course_code, item.course_title]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                            </p>
                          </div>
                          <p className="shrink-0 text-end text-[11px] leading-5 text-az-muted">
                            {item.at ? formatAbsoluteTime(item.at) : "—"}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title="لا مواعيد قادمة"
                    description="لا توجد محاضرات أو اختبارات مجدولة خلال الأسبوع القادم."
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>إجراءات سريعة</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {QUICK_ACTIONS.map((action) => {
                    const Icon = action.icon;
                    return (
                      <li key={action.label}>
                        <Link
                          href={action.href}
                          className="flex h-full flex-col items-center gap-1.5 rounded-az-md border border-az-line bg-az-subtle px-2 py-3 text-center transition-colors hover:border-az-gold/50 hover:bg-az-gold/10"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="text-[11px] font-bold text-az-ink">
                            {action.label}
                          </span>
                        </Link>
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
