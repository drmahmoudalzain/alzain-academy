"use client";

import {
  BookOpen,
  Eye,
  FileText,
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth/session";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  createLibraryItem,
  createLibraryItemUrl,
  createLibrarySection,
  deleteLibraryItem,
  deleteLibrarySection,
  fetchOwnerLibrary,
  fileKind,
  updateLibraryItem,
  updateLibrarySection,
  type OwnerLibraryItem,
  type OwnerLibrarySection,
} from "@/lib/owner/library";

function fileSize(bytes: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type ItemDraft = {
  sectionId: string;
  title: string;
  researcher: string;
  journal: string;
  publishYear: string;
  doi: string;
  abstract: string;
  description: string;
  kind: string;
  file: File | null;
};

const EMPTY_ITEM: ItemDraft = {
  sectionId: "",
  title: "",
  researcher: "",
  journal: "",
  publishYear: "",
  doi: "",
  abstract: "",
  description: "",
  kind: "",
  file: null,
};

type SectionDraft = {
  name: string;
  icon: string;
  position: string;
};

const EMPTY_SECTION: SectionDraft = { name: "", icon: "", position: "0" };

export function OwnerLibraryPage() {
  const { profile } = useAuth();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [sections, setSections] = useState<OwnerLibrarySection[]>([]);
  const [items, setItems] = useState<OwnerLibraryItem[]>([]);
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [itemModal, setItemModal] = useState<{
    item: OwnerLibraryItem | null;
  } | null>(null);
  const [itemDraft, setItemDraft] = useState<ItemDraft>(EMPTY_ITEM);
  const [itemBusy, setItemBusy] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] =
    useState<OwnerLibraryItem | null>(null);

  const [sectionModal, setSectionModal] = useState<{
    section: OwnerLibrarySection | null;
  } | null>(null);
  const [sectionDraft, setSectionDraft] = useState<SectionDraft>(EMPTY_SECTION);
  const [sectionBusy, setSectionBusy] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] =
    useState<OwnerLibrarySection | null>(null);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchOwnerLibrary();
      setSections(data.sections);
      setItems(data.items);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let active = true;

    void fetchOwnerLibrary()
      .then((data) => {
        if (!active) return;
        setSections(data.sections);
        setItems(data.items);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => {
      if (sectionFilter !== "all" && String(item.section_id) !== sectionFilter) {
        return false;
      }
      if (!search) return true;
      return `${item.title} ${item.researcher ?? ""} ${item.journal ?? ""} ${
        item.doi ?? ""
      }`
        .toLowerCase()
        .includes(search);
    });
  }, [items, query, sectionFilter]);

  const sectionCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of items) {
      map.set(item.section_id, (map.get(item.section_id) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const filesCount = items.filter((item) => item.filename).length;

  function openCreate() {
    setItemError(null);
    setItemDraft({
      ...EMPTY_ITEM,
      sectionId: sections[0] ? String(sections[0].id) : "",
    });
    setItemModal({ item: null });
  }

  function openEdit(item: OwnerLibraryItem) {
    setItemError(null);
    setItemDraft({
      sectionId: String(item.section_id),
      title: item.title,
      researcher: item.researcher ?? "",
      journal: item.journal ?? "",
      publishYear: item.publish_year ? String(item.publish_year) : "",
      doi: item.doi ?? "",
      abstract: item.abstract ?? "",
      description: item.description ?? "",
      kind: item.kind ?? "",
      file: null,
    });
    setItemModal({ item });
  }

  async function saveItem() {
    if (!itemModal || itemBusy) return;
    const title = itemDraft.title.trim();
    if (!itemDraft.sectionId) {
      setItemError("اختر قسم المكتبة.");
      return;
    }
    if (!title) {
      setItemError("عنوان المادة مطلوب.");
      return;
    }
    const year = itemDraft.publishYear.trim()
      ? Number(itemDraft.publishYear)
      : null;
    if (year !== null && (!Number.isInteger(year) || year < 1500 || year > 2100)) {
      setItemError("سنة النشر غير صالحة.");
      return;
    }
    if (itemDraft.file && itemDraft.file.size > 25 * 1024 * 1024) {
      setItemError("حجم الملف يجب ألا يتجاوز 25 ميجابايت.");
      return;
    }

    setItemBusy(true);
    setItemError(null);
    try {
      const input = {
        sectionId: Number(itemDraft.sectionId),
        title,
        researcher: itemDraft.researcher,
        journal: itemDraft.journal,
        publishYear: year,
        doi: itemDraft.doi,
        abstract: itemDraft.abstract,
        description: itemDraft.description,
        kind: itemDraft.kind || fileKind(itemDraft.file) || undefined,
        file: itemDraft.file,
      };

      if (itemModal.item) {
        await updateLibraryItem(itemModal.item, input);
        setNotice({ kind: "success", text: "تم تحديث مادة المكتبة." });
      } else {
        await createLibraryItem(input, profile?.id ?? null);
        setNotice({ kind: "success", text: "تمت إضافة مادة المكتبة." });
      }
      setItemModal(null);
      await load();
    } catch (error) {
      setItemError(
        error instanceof Error
          ? error.message
          : "تعذّر حفظ مادة المكتبة.",
      );
    } finally {
      setItemBusy(false);
    }
  }

  async function removeItem() {
    if (!deleteItemTarget) return;
    setItemBusy(true);
    try {
      await deleteLibraryItem(deleteItemTarget);
      setDeleteItemTarget(null);
      setNotice({ kind: "success", text: "تم حذف المادة من المكتبة." });
      await load();
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "تعذّر حذف المادة.",
      });
    } finally {
      setItemBusy(false);
    }
  }

  async function viewFile(item: OwnerLibraryItem) {
    if (!item.filename) return;
    try {
      const url = await createLibraryItemUrl(item.filename);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else
        setNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
    } catch {
      setNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
    }
  }

  function openCreateSection() {
    setSectionError(null);
    setSectionDraft({
      ...EMPTY_SECTION,
      position: String(sections.length),
    });
    setSectionModal({ section: null });
  }

  function openEditSection(section: OwnerLibrarySection) {
    setSectionError(null);
    setSectionDraft({
      name: section.name,
      icon: section.icon ?? "",
      position: String(section.position),
    });
    setSectionModal({ section });
  }

  async function saveSection() {
    if (!sectionModal || sectionBusy) return;
    if (!sectionDraft.name.trim()) {
      setSectionError("اسم القسم مطلوب.");
      return;
    }
    const position = Number(sectionDraft.position);
    if (!Number.isInteger(position) || position < 0) {
      setSectionError("ترتيب القسم غير صالح.");
      return;
    }

    setSectionBusy(true);
    setSectionError(null);
    try {
      if (sectionModal.section) {
        await updateLibrarySection(sectionModal.section.id, {
          name: sectionDraft.name,
          icon: sectionDraft.icon,
          position,
        });
        setNotice({ kind: "success", text: "تم تحديث قسم المكتبة." });
      } else {
        await createLibrarySection({
          name: sectionDraft.name,
          icon: sectionDraft.icon,
          position,
        });
        setNotice({ kind: "success", text: "تمت إضافة قسم المكتبة." });
      }
      setSectionModal(null);
      await load();
    } catch (error) {
      setSectionError(
        error instanceof Error ? error.message : "تعذّر حفظ القسم.",
      );
    } finally {
      setSectionBusy(false);
    }
  }

  async function removeSection() {
    if (!deleteSectionTarget) return;
    setSectionBusy(true);
    try {
      await deleteLibrarySection(deleteSectionTarget.id);
      setDeleteSectionTarget(null);
      setNotice({ kind: "success", text: "تم حذف القسم." });
      await load();
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "تعذّر حذف القسم.",
      });
    } finally {
      setSectionBusy(false);
    }
  }

  const columns: TableColumn<OwnerLibraryItem>[] = [
    {
      header: "المادة",
      primary: true,
      cell: (item) => (
        <span className="block">
          <span className="block font-semibold">{item.title}</span>
          <span className="mt-0.5 block text-[11px] text-az-muted">
            {item.researcher || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "القسم",
      cell: (item) => item.section_name || "—",
    },
    {
      header: "المجلة/السنة",
      cell: (item) => (
        <span className="block text-xs">
          <span className="block">{item.journal || "—"}</span>
          <span className="mt-0.5 block text-[10px] text-az-muted">
            {item.publish_year ?? "—"}
          </span>
        </span>
      ),
    },
    {
      header: "DOI",
      cell: (item) => (
        <span lang="en" dir="ltr" className="text-[11px]">
          {item.doi || "—"}
        </span>
      ),
    },
    {
      header: "الملف",
      cell: (item) =>
        item.filename ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <Pill tone="success" size="sm">
              {item.kind || "ملف"}
            </Pill>
            <span className="text-[10px] text-az-muted">
              {fileSize(item.size)}
            </span>
          </span>
        ) : (
          <Pill tone="neutral" size="sm">
            بدون ملف
          </Pill>
        ),
    },
    {
      header: "التاريخ",
      cell: (item) => formatAbsoluteTime(item.created_at),
    },
    {
      header: "إجراءات",
      cell: (item) => (
        <div className="flex flex-wrap items-center gap-1">
          {item.filename ? (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => void viewFile(item)}
              aria-label={`عرض ملف ${item.title}`}
              title="عرض الملف"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            onClick={() => openEdit(item)}
            aria-label={`تعديل ${item.title}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            تعديل
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="text-az-danger"
            onClick={() => setDeleteItemTarget(item)}
            aria-label={`حذف ${item.title}`}
            title="حذف"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">إدارة المكتبة</h2>
          <p className="mt-1 text-xs text-az-muted">
            إضافة المواد والأقسام والملفات، وهي تظهر مباشرة في مكتبة المالك
            والأستاذ والطالب.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
          <Button onClick={openCreate} disabled={sections.length === 0}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            إضافة مادة
          </Button>
        </div>
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل المكتبة"
          description="أعد المحاولة."
          action={
            <Button size="sm" variant="outline" onClick={() => void load()}>
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <StatGrid>
            <StatCard
              label="مواد المكتبة"
              value={formatCount(items.length)}
              icon={BookOpen}
              tone="navy"
            />
            <StatCard
              label="الأقسام"
              value={formatCount(sections.length)}
              icon={FolderPlus}
              tone="gold"
            />
            <StatCard
              label="الملفات"
              value={formatCount(filesCount)}
              icon={FileText}
              tone="success"
            />
          </StatGrid>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "rounded-az-sm border px-3 py-2 text-xs leading-5",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>مواد المكتبة</CardTitle>
              <Pill tone="neutral" size="sm">
                {formatCount(filtered.length)} من {formatCount(items.length)}
              </Pill>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 sm:grid-cols-2">
                <SearchInput
                  label="بحث في المكتبة"
                  placeholder="بحث بالعنوان أو الباحث أو المجلة…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <Select
                  aria-label="تصفية حسب القسم"
                  value={sectionFilter}
                  onChange={(event) => setSectionFilter(event.target.value)}
                >
                  <option value="all">كل الأقسام</option>
                  {sections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="mt-4">
                {status === "loading" ? (
                  <SkeletonTable rows={6} />
                ) : (
                  <ResponsiveTable
                    columns={columns}
                    rows={filtered}
                    getRowKey={(item) => String(item.id)}
                    caption="مواد المكتبة"
                    emptyState="لا توجد مواد في المكتبة بعد."
                  />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>أقسام المكتبة</CardTitle>
              <Button size="sm" variant="outline" onClick={openCreateSection}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                قسم جديد
              </Button>
            </CardHeader>
            <CardContent>
              {sections.length === 0 ? (
                <p className="text-xs text-az-muted">لا توجد أقسام بعد.</p>
              ) : (
                <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                  {sections.map((section) => (
                    <li
                      key={section.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-az-ink">
                        {section.name}
                        <span className="ms-2 text-[10px] font-normal text-az-muted">
                          {formatCount(sectionCounts.get(section.id) ?? 0)} مادة
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditSection(section)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          تعديل
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-az-danger"
                          onClick={() => setDeleteSectionTarget(section)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          حذف
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={itemModal !== null}
        onClose={() => {
          if (!itemBusy) setItemModal(null);
        }}
        title={itemModal?.item ? "تعديل مادة" : "إضافة مادة"}
        size="lg"
        closeOnBackdrop={!itemBusy}
        closeOnEscape={!itemBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setItemModal(null)}
              disabled={itemBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveItem()}
              disabled={itemBusy}
              aria-busy={itemBusy}
            >
              {itemBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ المادة
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {itemError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {itemError}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="library-section" label="القسم" required>
              <Select
                id="library-section"
                value={itemDraft.sectionId}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    sectionId: event.target.value,
                  }))
                }
                disabled={itemBusy}
              >
                <option value="">— اختر القسم —</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="library-year" label="سنة النشر">
              <Input
                id="library-year"
                type="number"
                min={1500}
                max={2100}
                value={itemDraft.publishYear}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    publishYear: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field
              id="library-title"
              label="العنوان"
              required
              className="sm:col-span-2"
            >
              <Input
                id="library-title"
                value={itemDraft.title}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field id="library-researcher" label="الباحث/المؤلف">
              <Input
                id="library-researcher"
                value={itemDraft.researcher}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    researcher: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field id="library-journal" label="المجلة/الناشر">
              <Input
                id="library-journal"
                value={itemDraft.journal}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    journal: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field id="library-doi" label="DOI" className="sm:col-span-2">
              <Input
                id="library-doi"
                dir="ltr"
                value={itemDraft.doi}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    doi: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field
              id="library-abstract"
              label="الملخص"
              className="sm:col-span-2"
            >
              <Textarea
                id="library-abstract"
                rows={3}
                value={itemDraft.abstract}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    abstract: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field
              id="library-description"
              label="وصف إضافي"
              className="sm:col-span-2"
            >
              <Textarea
                id="library-description"
                rows={2}
                value={itemDraft.description}
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                disabled={itemBusy}
              />
            </Field>
            <Field
              id="library-file"
              label="الملف (PDF/DOCX حتى 25MB)"
              className="sm:col-span-2"
            >
              <Input
                id="library-file"
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*"
                onChange={(event) =>
                  setItemDraft((current) => ({
                    ...current,
                    file: event.target.files?.[0] ?? null,
                  }))
                }
                disabled={itemBusy}
              />
              {itemModal?.item?.original_name ? (
                <p className="mt-1 text-[10px] text-az-muted">
                  الملف الحالي: {itemModal.item.original_name}
                </p>
              ) : null}
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteItemTarget !== null}
        onClose={() => {
          if (!itemBusy) setDeleteItemTarget(null);
        }}
        title="حذف مادة من المكتبة"
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteItemTarget(null)}
              disabled={itemBusy}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => void removeItem()}
              disabled={itemBusy}
            >
              {itemBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيُحذف «{deleteItemTarget?.title}» وملفه نهائيًا.
        </p>
      </Modal>

      <Modal
        open={sectionModal !== null}
        onClose={() => {
          if (!sectionBusy) setSectionModal(null);
        }}
        title={sectionModal?.section ? "تعديل قسم" : "قسم جديد"}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setSectionModal(null)}
              disabled={sectionBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveSection()}
              disabled={sectionBusy}
              aria-busy={sectionBusy}
            >
              {sectionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              حفظ القسم
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {sectionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {sectionError}
            </p>
          ) : null}
          <Field id="section-name" label="اسم القسم" required>
            <Input
              id="section-name"
              value={sectionDraft.name}
              onChange={(event) =>
                setSectionDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              disabled={sectionBusy}
            />
          </Field>
          <Field id="section-icon" label="الأيقونة (اختياري)">
            <Input
              id="section-icon"
              value={sectionDraft.icon}
              onChange={(event) =>
                setSectionDraft((current) => ({
                  ...current,
                  icon: event.target.value,
                }))
              }
              disabled={sectionBusy}
            />
          </Field>
          <Field id="section-position" label="الترتيب">
            <Input
              id="section-position"
              type="number"
              min={0}
              value={sectionDraft.position}
              onChange={(event) =>
                setSectionDraft((current) => ({
                  ...current,
                  position: event.target.value,
                }))
              }
              disabled={sectionBusy}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={deleteSectionTarget !== null}
        onClose={() => {
          if (!sectionBusy) setDeleteSectionTarget(null);
        }}
        title="حذف قسم"
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteSectionTarget(null)}
              disabled={sectionBusy}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => void removeSection()}
              disabled={sectionBusy}
            >
              {sectionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيُحذف قسم «{deleteSectionTarget?.name}». لا يمكن حذف قسم يحتوي مواد.
        </p>
      </Modal>
    </div>
  );
}
