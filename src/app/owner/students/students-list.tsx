"use client";

import { Download, Eye, RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { StudentExportDialog } from "@/components/students/student-export-dialog";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import type { OwnerStudent } from "@/lib/owner/students";
import { useOwnerStudents } from "@/lib/owner/use-owner-students";
import { toStudentExportRow } from "@/lib/students/export";
import { useStudentSelection } from "@/lib/students/use-student-selection";
import { StudentDetailsModal } from "./student-details";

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

const TRACK_TABS = [
  { value: "all", label: "كل المسارات" },
  { value: "bachelor_m", label: "بكالوريوس · ذكور" },
  { value: "bachelor_f", label: "بكالوريوس · إناث" },
  { value: "equiv", label: "معادل" },
  { value: "external", label: "خارجي" },
  { value: "grad", label: "دراسات عليا" },
];

const LEVEL_TABS = [
  { value: "all", label: "كل المستويات" },
  { value: "none", label: "بدون مستوى" },
  { value: "1", label: "الأول" },
  { value: "2", label: "الثاني" },
  { value: "3", label: "الثالث" },
  { value: "4", label: "الرابع" },
];

function trackLabel(track: string | null): string {
  return track ? (TRACK_LABELS[track] ?? track) : "—";
}

function levelLabel(level: number | null): string {
  return level ? (LEVEL_LABELS[level] ?? String(level)) : "—";
}

function genderLabel(gender: string | null): string {
  if (gender === "M") return "ذكر";
  if (gender === "F") return "أنثى";
  return "—";
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <Pill tone={active ? "success" : "danger"} size="sm" dot>
      {active ? "نشط" : "موقوف"}
    </Pill>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` || "؟";
}

const COLUMNS: TableColumn<OwnerStudent>[] = [
  {
    header: "الطالب",
    primary: true,
    cell: (student) => (
      <span className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-navy/5 text-[10px] font-bold text-az-navy">
          {initials(student.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            {student.name || "—"}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="block text-[10px] font-medium text-az-muted"
          >
            {student.platform_id || "—"}
          </span>
        </span>
      </span>
    ),
  },
  {
    header: "البريد",
    hideOnCard: true,
    cell: (student) => (
      <span lang="en" dir="ltr">
        {student.email || "—"}
      </span>
    ),
  },
  {
    header: "الرقم الجامعي",
    cell: (student) => (
      <span lang="en" dir="ltr">
        {student.university_id || "—"}
      </span>
    ),
  },
  {
    header: "المسار",
    cell: (student) => trackLabel(student.track),
  },
  {
    header: "المستوى",
    cell: (student) => levelLabel(student.level),
  },
  {
    header: "النوع",
    hideOnCard: true,
    cell: (student) => genderLabel(student.gender),
  },
  {
    header: "الحالة",
    cell: (student) => <StatusPill active={student.is_active} />,
  },
  {
    header: "النقاط",
    cell: (student) => (
      <span
        className="inline-flex flex-col"
        title={`الحضور: ${formatCount(student.points.attendance_points)} · التفاعل: ${formatCount(
          student.points.interaction_points,
        )} · الواجبات: ${formatCount(
          student.points.assignment_points,
        )} · الاختبارات: ${formatCount(student.points.exam_points)}`}
      >
        <span className="font-bold text-az-ink">
          {formatCount(student.points.total_points)}
        </span>
        <span className="text-[10px] text-az-muted">إجمالي النقاط</span>
      </span>
    ),
  },
];

export function StudentsList() {
  const { status, students, courses, refresh } = useOwnerStudents();
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("all");
  const [level, setLevel] = useState("all");
  const [selected, setSelected] = useState<OwnerStudent | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return students.filter((student) => {
      if (track !== "all" && student.track !== track) {
        return false;
      }

      if (level === "none" && student.level !== null) {
        return false;
      }

      if (level !== "all" && level !== "none" && String(student.level) !== level) {
        return false;
      }

      if (search) {
        const haystack =
          `${student.name} ${student.email ?? ""} ${student.university_id ?? ""} ${student.platform_id ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }

      return true;
    });
  }, [students, query, track, level]);

  const selection = useStudentSelection(filtered);
  const exportRows = useMemo(
    () => filtered.map(toStudentExportRow),
    [filtered],
  );
  const scopedExportRows =
    selection.selectedCount > 0
      ? selection.selectedRows.map(toStudentExportRow)
      : exportRows;

  const filtersLabel = useMemo(() => {
    const parts: string[] = [];
    if (query.trim()) parts.push(`بحث: ${query.trim()}`);
    if (track !== "all") {
      parts.push(
        `المسار: ${TRACK_TABS.find((item) => item.value === track)?.label ?? track}`,
      );
    }
    if (level !== "all") {
      parts.push(
        `المستوى: ${LEVEL_TABS.find((item) => item.value === level)?.label ?? level}`,
      );
    }
    return parts.join(" · ") || "كل الطلاب";
  }, [query, track, level]);

  const columns: TableColumn<OwnerStudent>[] = [
    {
      header: "تحديد",
      className: "w-10",
      cell: (student) => (
        <input
          type="checkbox"
          checked={selection.selectedIds.has(student.id)}
          onChange={() => selection.toggle(student.id)}
          aria-label={`تحديد ${student.name}`}
          className="h-4 w-4 accent-az-gold"
        />
      ),
    },
    ...COLUMNS,
    {
      header: "إجراء",
      cell: (student) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setSelected(student)}
          aria-label={`عرض بيانات ${student.name}`}
          className="whitespace-nowrap"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          التفاصيل
        </Button>
      ),
    },
  ];

  function handleChanged(text: string) {
    setNotice({ kind: "success", text });
    void refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الطلاب</h2>
          <p className="mt-1 text-xs text-az-muted">
            ابحث وصفّي الطلاب حسب المسار والمستوى، ثم صدّر النتائج أو المحدد.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setExportOpen(true)}
          disabled={loading || filtered.length === 0}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          تصدير
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة الطلاب</CardTitle>
          {status === "ready" ? (
            <Pill tone="neutral" size="sm">
              {formatCount(filtered.length)} من {formatCount(students.length)}
            </Pill>
          ) : null}
        </CardHeader>

        <CardContent>
          <div className="grid gap-2 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <SearchInput
              label="بحث في الطلاب"
              placeholder="بحث بالاسم أو البريد أو الرمز أو الرقم الجامعي…"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              aria-label="تصفية حسب المسار"
              value={track}
              onChange={(event) => setTrack(event.target.value)}
            >
              {TRACK_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  {tab.label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="تصفية حسب المستوى"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            >
              {LEVEL_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  {tab.label}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              onClick={() => void refresh()}
              disabled={loading}
              aria-busy={loading}
            >
              <RefreshCw
                className={
                  loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"
                }
                aria-hidden="true"
              />
              تحديث
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-az-ink">
              <input
                type="checkbox"
                checked={selection.allSelected}
                onChange={selection.toggleAll}
                className="h-4 w-4 accent-az-gold"
              />
              تحديد كل النتائج ({formatCount(filtered.length)})
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-az-muted">
                {selection.selectedCount > 0
                  ? `${formatCount(selection.selectedCount)} محدد`
                  : "لم يُحدد أحد"}
              </span>
              {selection.selectedCount > 0 ? (
                <Button size="sm" variant="ghost" onClick={selection.clear}>
                  إلغاء التحديد
                </Button>
              ) : null}
            </div>
          </div>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "mt-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

          <div className="mt-4">
            {loading ? (
              <SkeletonTable rows={6} />
            ) : status === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل الطلاب"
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
              <ResponsiveTable
                columns={columns}
                rows={filtered}
                getRowKey={(student) => String(student.id)}
                caption="قائمة طلاب المنصة"
                emptyState={
                  students.length === 0
                    ? "لا يوجد طلاب مسجلون بعد."
                    : "لا توجد نتائج مطابقة للبحث أو التصفية."
                }
              />
            )}
          </div>
        </CardContent>
      </Card>

      {selected ? (
        <StudentDetailsModal
          student={selected}
          courses={courses}
          onClose={() => setSelected(null)}
          onChanged={handleChanged}
        />
      ) : null}

      <StudentExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        rows={scopedExportRows}
        title="قائمة الطلاب"
        filters={`${filtersLabel} · ${
          selection.selectedCount > 0 ? "المحددون" : "كل النتائج المفلترة"
        }`}
      />
    </div>
  );
}
