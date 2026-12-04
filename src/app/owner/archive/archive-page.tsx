"use client";

import { Eye, RefreshCw, WifiOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonTable } from "@/components/ui/skeleton";
import type { ArchivedRecord } from "@/lib/owner/archive";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import { useOwnerArchive } from "@/lib/owner/use-owner-archive";

function jsonText(value: unknown): string {
  if (value === null || value === undefined) return "—";
  try {
    return JSON.stringify(value, null, 2) ?? "—";
  } catch {
    return "—";
  }
}

const COURSE_COLUMNS: TableColumn<{
  id: number;
  code: string;
  title: string;
  teacher_name: string | null;
}>[] = [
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
    header: "الأستاذ",
    cell: (course) => course.teacher_name || "—",
  },
];

export function ArchivePage() {
  const { status, data, refresh } = useOwnerArchive();
  const [selected, setSelected] = useState<ArchivedRecord | null>(null);
  const loading = status === "loading";

  const recordColumns: TableColumn<ArchivedRecord>[] = [
    {
      header: "السجل",
      primary: true,
      cell: (record) => (
        <span className="block">
          <span className="block font-semibold">
            {record.label || `سجل #${record.id}`}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {record.table_name}
          </span>
        </span>
      ),
    },
    {
      header: "معرّف السجل",
      cell: (record) =>
        record.record_id === null ? "—" : formatCount(record.record_id),
    },
    {
      header: "تاريخ الأرشفة",
      cell: (record) =>
        record.archived_at ? formatAbsoluteTime(record.archived_at) : "—",
    },
    {
      header: "بواسطة",
      cell: (record) => record.archived_by_name || "—",
    },
    {
      header: "التفاصيل",
      cell: (record) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setSelected(record)}
          aria-label={`عرض تفاصيل سجل ${record.label ?? record.id}`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          عرض
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الأرشيف</h2>
          <p className="mt-1 text-xs text-az-muted">
            المقررات المؤرشفة وسجلات الأرشيف الأخيرة.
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

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل الأرشيف"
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
          <Card>
            <CardHeader>
              <CardTitle>المقررات المؤرشفة</CardTitle>
              {data ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(data.courses.length)}
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              {loading ? (
                <SkeletonTable rows={3} />
              ) : (
                <ResponsiveTable
                  columns={COURSE_COLUMNS}
                  rows={data?.courses ?? []}
                  getRowKey={(course) => String(course.id)}
                  caption="المقررات المؤرشفة"
                  emptyState="لا توجد مقررات مؤرشفة."
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>سجلات الأرشيف</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  آخر 50 سجلًا محفوظًا من عمليات الأرشفة.
                </p>
              </div>
              {data ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(data.records.length)}
                </Pill>
              ) : null}
            </CardHeader>
            <CardContent>
              {loading ? (
                <SkeletonTable rows={6} />
              ) : (
                <ResponsiveTable
                  columns={recordColumns}
                  rows={data?.records ?? []}
                  getRowKey={(record) => String(record.id)}
                  caption="سجلات الأرشيف"
                  emptyState="لا توجد سجلات أرشيف."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={`سجل أرشيف #${selected?.id ?? ""}`}
        description={
          selected
            ? `${selected.table_name}${
                selected.label ? ` — ${selected.label}` : ""
              }`
            : undefined
        }
        size="lg"
        footer={<Button onClick={() => setSelected(null)}>إغلاق</Button>}
      >
        <pre
          dir="ltr"
          className="max-h-[55vh] overflow-auto rounded-az-sm border border-az-line bg-az-subtle p-3 text-left text-[11px] leading-5 text-az-ink"
        >
          {jsonText(selected?.data)}
        </pre>
      </Modal>
    </div>
  );
}
