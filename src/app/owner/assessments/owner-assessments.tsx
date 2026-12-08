"use client";

import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageSquare,
  RefreshCw,
  Star,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import type {
  OwnerAssessmentCourse,
  OwnerAssessmentItem,
} from "@/lib/owner/assessments";
import { useOwnerAssessments } from "@/lib/owner/use-owner-assessments";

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

function trackLabel(track: string): string {
  return TRACK_LABELS[track] ?? track ?? "—";
}

function levelLabel(level: number | null): string {
  return level ? (LEVEL_LABELS[level] ?? String(level)) : "—";
}

function kindLabel(kind: string): string {
  if (kind === "assignment") return "واجب";
  if (kind === "quiz") return "اختبار قصير";
  return "اختبار";
}

function compliancePill(
  course: OwnerAssessmentCourse,
  policies: { target_points: number; assignment_count: number },
) {
  if (course.compliant === null) {
    return (
      <Pill tone="neutral" size="sm">
        لا ينطبق
      </Pill>
    );
  }
  return (
    <Pill tone={course.compliant ? "success" : "warning"} size="sm" dot>
      {course.compliant
        ? `ممتثل ${policies.assignment_count}/${policies.target_points}`
        : "غير ممتثل"}
    </Pill>
  );
}

function AssessmentRow({ item }: { item: OwnerAssessmentItem }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 border-b border-az-line px-3 py-2.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-az-ink">
          {item.title || "—"}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
          <Pill
            tone={item.is_published ? "success" : "neutral"}
            size="sm"
            dot
          >
            {item.is_published ? "منشور" : "مسودة"}
          </Pill>
          <span>
            {kindLabel(item.exam_kind)} · {formatCount(item.question_count)}{" "}
            سؤال · {formatCount(item.total_points)} نقطة
          </span>
          <span>· {formatCount(item.attempts_count)} تسليم</span>
          {item.pending_essays > 0 ? (
            <span className="text-az-warn">
              · {formatCount(item.pending_essays)} مقالي معلّق
            </span>
          ) : null}
        </div>
      </div>
      <span className="shrink-0 text-[10px] text-az-muted">
        {item.last_submission_at
          ? formatAbsoluteTime(item.last_submission_at)
          : "لا تسليمات"}
      </span>
    </li>
  );
}

export function OwnerAssessmentsPage() {
  const [track, setTrack] = useState("all");
  const [level, setLevel] = useState("all");
  const { status, data, refresh } = useOwnerAssessments(track, level);
  const [selected, setSelected] = useState<OwnerAssessmentCourse | null>(null);

  const loading = status === "loading";
  const stats = data?.stats;
  const policies = data?.policies ?? {
    target_points: 300,
    pass_points: 150,
    assignment_count: 10,
  };

  const cards = useMemo(
    () => [
      {
        label: "المقررات",
        value: stats?.courses ?? 0,
        icon: BookOpen,
        tone: "navy" as const,
      },
      {
        label: "اختبارات منشورة",
        value: stats?.exams_published ?? 0,
        hint: `من ${formatCount(stats?.exams_total ?? 0)}`,
        icon: FileText,
        tone: "gold" as const,
      },
      {
        label: "واجبات منشورة",
        value: stats?.assignments_published ?? 0,
        hint: `من ${formatCount(stats?.assignments_total ?? 0)}`,
        icon: ClipboardList,
        tone: "info" as const,
      },
      {
        label: `مقررات ممتثلة ${policies.assignment_count}/${policies.target_points}`,
        value: stats?.compliant_courses ?? 0,
        icon: CheckCircle2,
        tone: "success" as const,
      },
      {
        label: "تسليمات",
        value: stats?.attempts ?? 0,
        icon: GraduationCap,
        tone: "navy" as const,
      },
      {
        label: "مقالي معلّق",
        value: stats?.pending_essays ?? 0,
        hint:
          (stats?.pending_attempts ?? 0) > 0
            ? `${formatCount(stats?.pending_attempts ?? 0)} محاولة`
            : undefined,
        icon: MessageSquare,
        tone: "warning" as const,
      },
    ],
    [stats, policies.assignment_count, policies.target_points],
  );

  const columns: TableColumn<OwnerAssessmentCourse>[] = [
    {
      header: "المقرر",
      primary: true,
      cell: (course) => (
        <span className="block">
          <span className="block font-semibold">{course.title || "—"}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {course.code || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "المسار",
      cell: (course) => (
        <span className="block text-xs">
          <span className="block">{trackLabel(course.track)}</span>
          <span className="mt-0.5 block text-[10px] text-az-muted">
            المستوى {levelLabel(course.level)}
          </span>
        </span>
      ),
    },
    {
      header: "الأستاذ",
      cell: (course) => course.teacher_name || "—",
    },
    {
      header: "الاختبارات",
      cell: (course) =>
        `${formatCount(course.exams_published)} / ${formatCount(course.exams_total)}`,
    },
    {
      header: "الواجبات",
      cell: (course) =>
        `${formatCount(course.assignments_published)} / ${formatCount(course.assignments_total)}`,
    },
    {
      header: "نقاط الواجبات",
      cell: (course) =>
        course.compliant === null
          ? "—"
          : `${formatCount(course.assignment_points)} / ${formatCount(policies.target_points)}`,
    },
    {
      header: "الامتثال",
      cell: (course) => compliancePill(course, policies),
    },
    {
      header: "التسليمات",
      cell: (course) => (
        <span className="block text-xs">
          <span className="block font-semibold">
            {formatCount(course.attempts_total)}
          </span>
          {course.pending_essays > 0 ? (
            <span className="mt-0.5 block text-[10px] text-az-warn">
              {formatCount(course.pending_essays)} مقالي معلّق
            </span>
          ) : null}
        </span>
      ),
    },
    {
      header: "آخر تسليم",
      cell: (course) =>
        course.last_submission_at
          ? formatAbsoluteTime(course.last_submission_at)
          : "—",
    },
    {
      header: "إجراء",
      cell: (course) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelected(course)}
          className="whitespace-nowrap"
        >
          التفاصيل
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">تقييمات المنصة</h2>
          <p className="mt-1 text-xs text-az-muted">
            متابعة النشر والتسليمات وامتثال {formatCount(policies.assignment_count)} واجبات /{" "}
            {formatCount(policies.target_points)} نقطة حسب المسار والمستوى.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void refresh()}
          disabled={loading}
          aria-busy={loading}
        >
          <RefreshCw
            className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
            aria-hidden="true"
          />
          تحديث
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-az-muted">
              المسار
            </span>
            <Select
              value={track}
              onChange={(event) => setTrack(event.target.value)}
              aria-label="تصفية حسب المسار"
            >
              <option value="all">كل المسارات</option>
              {Object.entries(TRACK_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-az-muted">
              المستوى
            </span>
            <Select
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              aria-label="تصفية حسب المستوى"
            >
              <option value="all">كل المستويات</option>
              {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  المستوى {label}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-az-muted">
          امتثال {formatCount(policies.assignment_count)}/
          {formatCount(policies.target_points)} يُطبق على مسارات المعادل
          والخارجي والدراسات العليا: {formatCount(policies.assignment_count)}{" "}
          واجبات منشورة على الأقل ومجموع نقاطها{" "}
          {formatCount(policies.target_points)} أو أكثر.
        </p>
      </Card>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل تقرير التقييمات"
          description="تحقّق من صلاحية المالك والاتصال ثم أعد المحاولة."
          action={
            <Button size="sm" variant="outline" onClick={() => void refresh()}>
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="ملخص التقييمات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                {cards.map((card) => (
                  <StatCard
                    key={card.label}
                    label={card.label}
                    value={formatCount(card.value)}
                    hint={card.hint}
                    icon={card.icon}
                    tone={card.tone}
                  />
                ))}
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>المقررات والتقييمات</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  {stats?.last_submission_at
                    ? `آخر تسليم: ${formatAbsoluteTime(stats.last_submission_at)}`
                    : "لا تسليمات بعد."}
                </p>
              </div>
              <Pill tone="neutral" size="sm">
                {formatCount(data?.courses.length ?? 0)} مقرر
              </Pill>
            </CardHeader>
            <CardContent>
              {loading ? (
                <SkeletonTable rows={6} />
              ) : (
                <ResponsiveTable
                  columns={columns}
                  rows={data?.courses ?? []}
                  getRowKey={(course) => String(course.id)}
                  caption="تقييمات المقررات حسب المسار والمستوى"
                  emptyState="لا توجد مقررات مطابقة للتصفية الحالية."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title || "تفاصيل التقييمات"}
        description={
          selected
            ? `${selected.code} · ${trackLabel(selected.track)} · المستوى ${levelLabel(selected.level)}`
            : undefined
        }
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelected(null)}>
            إغلاق
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2 text-center">
                <dt className="text-[10px] text-az-muted">الاختبارات</dt>
                <dd className="mt-0.5 font-bold text-az-ink">
                  {formatCount(selected.exams_published)} /{" "}
                  {formatCount(selected.exams_total)}
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2 text-center">
                <dt className="text-[10px] text-az-muted">الواجبات</dt>
                <dd className="mt-0.5 font-bold text-az-ink">
                  {formatCount(selected.assignments_published)} /{" "}
                  {formatCount(selected.assignments_total)}
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2 text-center">
                <dt className="text-[10px] text-az-muted">نقاط الواجبات</dt>
                <dd className="mt-0.5 font-bold text-az-ink">
                  {selected.compliant === null
                    ? "—"
                    : `${formatCount(selected.assignment_points)} / ${formatCount(policies.target_points)}`}
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2 text-center">
                <dt className="text-[10px] text-az-muted">الامتثال</dt>
                <dd className="mt-0.5">{compliancePill(selected, policies)}</dd>
              </div>
            </dl>

            {selected.assessments.length === 0 ? (
              <EmptyState
                icon={Star}
                title="لا توجد تقييمات"
                description="لم يُنشئ الأستاذ اختبارات أو واجبات لهذا المقرر بعد."
              />
            ) : (
              <ul className="overflow-hidden rounded-az-sm border border-az-line">
                {selected.assessments.map((item) => (
                  <AssessmentRow key={item.id} item={item} />
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
