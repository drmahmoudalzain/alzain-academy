"use client";

import { Eye, RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import type { OwnerStudent } from "@/lib/owner/students";
import { useOwnerStudents } from "@/lib/owner/use-owner-students";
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

type FilterTabProps = {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
};

function FilterTab({ label, count, active, onClick }: FilterTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-az-gold bg-az-gold/10 text-az-ink"
          : "border-az-line bg-az-surface text-az-muted hover:border-az-line-strong hover:text-az-ink",
      )}
    >
      {label}
      <span className="rounded-full bg-az-subtle px-1.5 text-[10px] font-bold text-az-muted">
        {formatCount(count)}
      </span>
    </button>
  );
}

const COLUMNS: TableColumn<OwnerStudent>[] = [
  {
    header: "الطالب",
    primary: true,
    cell: (student) => (
      <span className="block">
        <span className="block font-semibold">{student.name || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {student.platform_id || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "البريد",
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
    cell: (student) => genderLabel(student.gender),
  },
  {
    header: "الحالة",
    cell: (student) => <StatusPill active={student.is_active} />,
  },
];

export function StudentsList() {
  const { status, students, courses, refresh } = useOwnerStudents();
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("all");
  const [level, setLevel] = useState("all");
  const [selected, setSelected] = useState<OwnerStudent | null>(null);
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

  const trackCounts = useMemo(() => {
    const counts: Record<string, number> = { all: students.length };
    for (const student of students) {
      const key = student.track ?? "none";
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [students]);

  const levelCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: students.length,
      none: 0,
    };
    for (const student of students) {
      if (student.level === null) {
        counts.none += 1;
      } else {
        const key = String(student.level);
        counts[key] = (counts[key] ?? 0) + 1;
      }
    }
    return counts;
  }, [students]);

  const columns: TableColumn<OwnerStudent>[] = [
    ...COLUMNS,
    {
      header: "إجراء",
      cell: (student) => (
        <Button
          size="sm"
          variant="ghost"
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
      <div>
        <h2 className="text-lg font-bold text-az-ink">الطلاب</h2>
        <p className="mt-1 text-xs text-az-muted">
          ابحث وصفّي الطلاب حسب المسار والمستوى.
        </p>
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
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <SearchInput
              label="بحث في الطلاب"
              placeholder="بحث بالاسم أو البريد أو الرمز أو الرقم الجامعي…"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />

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

          <div className="mt-4 space-y-3">
            <div>
              <p className="mb-2 text-[11px] font-semibold text-az-muted">
                المسار
              </p>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="تصفية حسب المسار"
              >
                {TRACK_TABS.map((tab) => (
                  <FilterTab
                    key={tab.value}
                    label={tab.label}
                    count={trackCounts[tab.value] ?? 0}
                    active={track === tab.value}
                    onClick={() => setTrack(tab.value)}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold text-az-muted">
                المستوى
              </p>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="تصفية حسب المستوى"
              >
                {LEVEL_TABS.map((tab) => (
                  <FilterTab
                    key={tab.value}
                    label={tab.label}
                    count={levelCounts[tab.value] ?? 0}
                    active={level === tab.value}
                    onClick={() => setLevel(tab.value)}
                  />
                ))}
              </div>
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
    </div>
  );
}
