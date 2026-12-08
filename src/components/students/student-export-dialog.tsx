"use client";

import {
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  exportStudentsExcel,
  exportStudentsWord,
  printStudentsPdf,
  type StudentExportMeta,
  type StudentExportRow,
} from "@/lib/students/export";

type ExportFormat = "excel" | "word" | "pdf";

type StudentExportDialogProps = {
  open: boolean;
  onClose: () => void;
  rows: StudentExportRow[];
  title: string;
  filters: string;
};

export function StudentExportDialog({
  open,
  onClose,
  rows,
  title,
  filters,
}: StudentExportDialogProps) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  const meta: StudentExportMeta = { title, filters };

  async function run(format: ExportFormat) {
    if (busy || rows.length === 0) return;
    setBusy(format);
    setError(null);
    try {
      if (format === "excel") {
        await exportStudentsExcel(rows, meta);
      } else if (format === "word") {
        await exportStudentsWord(rows, meta);
      } else {
        printStudentsPdf(rows, meta);
      }
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "تعذّر إنشاء ملف التصدير. حاول مرة أخرى.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      title="تصدير بيانات الطلاب"
      description={`سيتم تصدير ${rows.length} طالبًا وفق النتائج المحددة أو المفلترة.`}
      size="md"
    >
      <div className="space-y-3">
        {error ? (
          <p
            role="alert"
            className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-3">
          <Button
            variant="outline"
            onClick={() => void run("excel")}
            disabled={busy !== null || rows.length === 0}
            aria-busy={busy === "excel"}
            className="h-auto flex-col gap-1.5 py-3"
          >
            {busy === "excel" ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{busy === "excel" ? "جارٍ التجهيز…" : "Excel"}</span>
            <span className="text-[10px] font-normal text-az-muted">
              ملف .xlsx
            </span>
          </Button>

          <Button
            variant="outline"
            onClick={() => void run("word")}
            disabled={busy !== null || rows.length === 0}
            aria-busy={busy === "word"}
            className="h-auto flex-col gap-1.5 py-3"
          >
            {busy === "word" ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{busy === "word" ? "جارٍ التجهيز…" : "Word"}</span>
            <span className="text-[10px] font-normal text-az-muted">
              ملف .docx
            </span>
          </Button>

          <Button
            variant="gold"
            onClick={() => void run("pdf")}
            disabled={busy !== null || rows.length === 0}
            aria-busy={busy === "pdf"}
            className="h-auto flex-col gap-1.5 py-3"
          >
            {busy === "pdf" ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Printer className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{busy === "pdf" ? "جارٍ الفتح…" : "PDF / طباعة"}</span>
            <span className="text-[10px] font-normal text-az-muted">
              معاينة RTL
            </span>
          </Button>
        </div>

        <p className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
          يتضمن الملف بيانات الطالب والنقاط الإجمالية وتفصيل الحضور والتفاعل
          والواجبات والاختبارات. للـPDF اختر «حفظ كـ PDF» من نافذة الطباعة.
        </p>

        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose} disabled={busy !== null}>
            إلغاء
          </Button>
        </div>
      </div>
    </Modal>
  );
}
