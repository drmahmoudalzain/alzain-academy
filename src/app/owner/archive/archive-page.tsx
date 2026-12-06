"use client";

import {
  CheckCircle2,
  Eye,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from "lucide-react";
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
import { restoreArchiveRecord } from "@/lib/owner/archive";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import { useOwnerArchive } from "@/lib/owner/use-owner-archive";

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
  const { status, data, refresh, loadMore, loadingMore } = useOwnerArchive();
  const [selected, setSelected] = useState<ArchivedRecord | null>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const loading = status === "loading";

  async function handleRestore(record: ArchivedRecord) {
    if (restoringId !== null) return;
    setRestoringId(record.id);
    setNotice(null);
    try {
      const result = await restoreArchiveRecord(record.id);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setNotice({
        kind: "success",
        text:
          record.table_name === "user"
            ? "تمت استعادة المستخدم وبياناته. أعد إنشاء دخول له من صفحة المستخدمين."
            : "تمت استعادة السجل وبياناته المرتبطة.",
      });
      await refresh();
    } finally {
      setRestoringId(null);
    }
  }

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
      header: "الحالة",
      cell: (record) =>
        record.is_restorable ? (
          record.restored_at ? (
            <Pill tone="success" size="sm" dot>
              مستعاد
            </Pill>
          ) : (
            <Pill tone="warning" size="sm" dot>
              قابل للاستعادة
            </Pill>
          )
        ) : (
          <Pill tone="neutral" size="sm">
            سجل
          </Pill>
        ),
    },
    {
      header: "الإجراءات",
      cell: (record) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelected(record)}
            aria-label={`عرض تفاصيل سجل ${record.label ?? record.id}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            عرض
          </Button>
          {record.is_restorable && !record.restored_at ? (
            <Button
              size="sm"
              variant="success"
              onClick={() => void handleRestore(record)}
              disabled={restoringId !== null}
              aria-busy={restoringId === record.id}
            >
              {restoringId === record.id ? (
                <RotateCcw
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              استعادة
            </Button>
          ) : record.restored_at ? (
            <span className="inline-flex items-center gap-1 text-[10px] text-az-ok">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {formatAbsoluteTime(record.restored_at)}
            </span>
          ) : null}
        </div>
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

      {notice ? (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            notice.kind === "error"
              ? "rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              : "rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs text-az-ok"
          }
        >
          {notice.text}
        </div>
      ) : null}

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
                  السجلات المحفوظة من عمليات الأرشفة، مع إمكانية استعادة
                  السجلات القابلة للاستعادة.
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
              {data?.hasMore ? (
                <div className="mt-4 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                    aria-busy={loadingMore}
                  >
                    <RefreshCw
                      className={
                        loadingMore
                          ? "h-4 w-4 animate-spin"
                          : "h-4 w-4"
                      }
                      aria-hidden="true"
                    />
                    عرض المزيد
                  </Button>
                </div>
              ) : null}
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
        {selected ? (
          <dl className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">النوع</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {selected.table_name}
              </dd>
            </div>
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">معرّف السجل</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {selected.record_id ?? "—"}
              </dd>
            </div>
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">تاريخ الأرشفة</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {formatAbsoluteTime(selected.archived_at)}
              </dd>
            </div>
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">أرشفه</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {selected.archived_by_name ?? "—"}
              </dd>
            </div>
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">الحالة</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {selected.restored_at
                  ? `مستعاد في ${formatAbsoluteTime(selected.restored_at)}`
                  : selected.is_restorable
                    ? "قابل للاستعادة"
                    : "سجل للعرض"}
              </dd>
            </div>
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
              <dt className="text-[10px] text-az-muted">استعاد بواسطة</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {selected.restored_by_name ?? "—"}
              </dd>
            </div>
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
