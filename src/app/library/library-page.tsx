"use client";

import {
  BookOpen,
  Eye,
  FileText,
  Library,
  Loader2,
  RefreshCw,
  Star,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  createLibraryFileUrl,
  type LibraryItem,
} from "@/lib/shared/library";
import { useLibrary } from "@/lib/shared/use-library";

function fileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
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

export function LibraryPage() {
  const { profile } = useAuth();
  const { status, sections, items, favoriteIds, refresh, toggleFavorite } =
    useLibrary(profile?.id ?? null);

  const [sectionFilter, setSectionFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [preview, setPreview] = useState<LibraryItem | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loading = status === "loading";
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const sectionMap = useMemo(
    () => new Map(sections.map((section) => [section.id, section.name])),
    [sections],
  );

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return items
      .filter((item) => {
        if (
          sectionFilter !== "all" &&
          String(item.section_id) !== sectionFilter
        ) {
          return false;
        }
        if (favoritesOnly && !favoriteSet.has(item.id)) return false;
        if (search) {
          const haystack =
            `${item.title} ${item.researcher ?? ""} ${item.journal ?? ""} ${item.abstract ?? ""} ${item.description ?? ""} ${item.doi ?? ""}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title, "ar");
        if (sort === "year") {
          return (b.publish_year ?? 0) - (a.publish_year ?? 0);
        }
        return String(b.created_at).localeCompare(String(a.created_at));
      });
  }, [items, sectionFilter, favoritesOnly, query, sort, favoriteSet]);

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const item of items) {
      const key = String(item.section_id);
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [items]);

  async function handleFavorite(item: LibraryItem) {
    setNotice(null);
    try {
      await toggleFavorite(item.id);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "تعذّر تحديث المفضلة.",
      );
    }
  }

  async function openPreview(item: LibraryItem) {
    setPreview(item);
    setFileUrl(null);
    setFileError(null);

    if (!item.filename) {
      setFileLoading(false);
      return;
    }

    setFileLoading(true);
    try {
      const url = await createLibraryFileUrl(item.filename);
      setFileUrl(url);
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : "تعذّر تجهيز رابط الملف.",
      );
    } finally {
      setFileLoading(false);
    }
  }

  function closePreview() {
    setPreview(null);
    setFileUrl(null);
    setFileError(null);
    setFileLoading(false);
  }

  const favoritesCount = favoriteIds.length;
  const filesCount = items.filter((item) => item.filename).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">المكتبة</h2>
          <p className="mt-1 text-xs text-az-muted">
            ابحث في مواد المكتبة، أضفها للمفضلة، وعاين ملفاتها.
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
          title="تعذّر تحميل المكتبة"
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
          <section aria-label="ملخص المكتبة">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي المواد"
                  value={formatCount(items.length)}
                  icon={BookOpen}
                  tone="navy"
                />
                <StatCard
                  label="المفضلة"
                  value={formatCount(favoritesCount)}
                  icon={Star}
                  tone="gold"
                />
                <StatCard
                  label="الأقسام"
                  value={formatCount(sections.length)}
                  icon={Library}
                  tone="info"
                />
                <StatCard
                  label="ملفات مرفقة"
                  value={formatCount(filesCount)}
                  icon={FileText}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>مواد المكتبة</CardTitle>
              <Pill tone="neutral" size="sm">
                {formatCount(filtered.length)} من {formatCount(items.length)}
              </Pill>
            </CardHeader>

            <CardContent>
              <div className="flex flex-wrap gap-2">
                <FilterTab
                  label="كل الأقسام"
                  count={sectionCounts.all ?? 0}
                  active={sectionFilter === "all"}
                  onClick={() => setSectionFilter("all")}
                />
                {sections.map((section) => (
                  <FilterTab
                    key={section.id}
                    label={section.name}
                    count={sectionCounts[String(section.id)] ?? 0}
                    active={sectionFilter === String(section.id)}
                    onClick={() => setSectionFilter(String(section.id))}
                  />
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <SearchInput
                  wrapperClassName="sm:col-span-2"
                  label="بحث في المكتبة"
                  placeholder="بحث بالعنوان أو الباحث أو المجلة…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <Select
                  aria-label="ترتيب المواد"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="recent">الأحدث</option>
                  <option value="title">حسب العنوان</option>
                  <option value="year">حسب سنة النشر</option>
                </Select>

                <Button
                  variant={favoritesOnly ? "gold" : "outline"}
                  onClick={() => setFavoritesOnly((current) => !current)}
                  aria-pressed={favoritesOnly}
                >
                  <Star
                    className={cn(
                      "h-3.5 w-3.5",
                      favoritesOnly && "fill-current",
                    )}
                    aria-hidden="true"
                  />
                  المفضلة فقط
                </Button>
              </div>

              {notice ? (
                <p
                  role="alert"
                  className="mt-3 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
                >
                  {notice}
                </p>
              ) : null}

              <div className="mt-4">
                {loading ? (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <Card key={index} className="p-4">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="mt-3 h-6 w-2/3" />
                        <Skeleton className="mt-2 h-3 w-full" />
                        <Skeleton className="mt-3 h-9 w-full" />
                      </Card>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <EmptyState
                    icon={Library}
                    title={
                      items.length === 0
                        ? "لا توجد مواد في المكتبة"
                        : "لا توجد مواد مطابقة"
                    }
                    description={
                      items.length === 0
                        ? "ستظهر مواد المكتبة هنا بعد إضافتها."
                        : "جرّب تغيير القسم أو البحث أو المفضلة."
                    }
                  />
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((item) => {
                      const favorite = favoriteSet.has(item.id);

                      return (
                        <li key={item.id}>
                          <Card className="flex h-full flex-col p-4">
                            <div className="flex items-start justify-between gap-2">
                              <Pill tone="info" size="sm">
                                {sectionMap.get(item.section_id) || "عام"}
                              </Pill>
                              <button
                                type="button"
                                onClick={() => void handleFavorite(item)}
                                aria-label={
                                  favorite
                                    ? `إزالة «${item.title}» من المفضلة`
                                    : `إضافة «${item.title}» إلى المفضلة`
                                }
                                aria-pressed={favorite}
                                className={cn(
                                  "grid h-8 w-8 place-items-center rounded-full border transition-colors",
                                  favorite
                                    ? "border-az-gold bg-az-gold/10 text-az-gold-dark"
                                    : "border-az-line text-az-muted hover:bg-az-subtle",
                                )}
                              >
                                <Star
                                  className={cn(
                                    "h-4 w-4",
                                    favorite && "fill-current",
                                  )}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            <h3 className="mt-2 text-sm font-bold text-az-ink">
                              {item.title || "مادة"}
                            </h3>
                            <p className="mt-1 text-[11px] leading-5 text-az-muted">
                              {[item.researcher, item.journal, item.publish_year]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </p>

                            {item.abstract ? (
                              <p className="mt-2 line-clamp-3 text-[11px] leading-5 text-az-muted">
                                {item.abstract}
                              </p>
                            ) : null}

                            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                              <span className="text-[10px] text-az-muted">
                                {item.filename
                                  ? `ملف ${fileSize(item.size)}`
                                  : "بدون ملف"}
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void openPreview(item)}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                معاينة
                              </Button>
                            </div>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={preview !== null}
        onClose={closePreview}
        title={preview?.title || "معاينة المادة"}
        description={
          preview
            ? [preview.researcher, preview.journal, preview.publish_year]
                .filter(Boolean)
                .join(" · ") || undefined
            : undefined
        }
        size="lg"
        footer={<Button onClick={closePreview}>إغلاق</Button>}
      >
        {preview ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Pill tone="info" size="sm">
                {sectionMap.get(preview.section_id) || "عام"}
              </Pill>
              {preview.kind ? (
                <Pill tone="neutral" size="sm">
                  {preview.kind}
                </Pill>
              ) : null}
              {preview.mime ? (
                <Pill tone="neutral" size="sm">
                  {preview.mime}
                </Pill>
              ) : null}
            </div>

            {preview.abstract || preview.description ? (
              <div>
                <h3 className="text-xs font-bold text-az-ink">الملخص</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-az-muted">
                  {preview.abstract || preview.description}
                </p>
              </div>
            ) : null}

            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-az-muted">الباحث</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {preview.researcher || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">سنة النشر</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {preview.publish_year
                    ? formatCount(preview.publish_year)
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">DOI</dt>
                <dd
                  className="mt-0.5 text-sm font-semibold text-az-ink"
                  dir="ltr"
                >
                  {preview.doi || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-az-muted">حجم الملف</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {fileSize(preview.size)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] text-az-muted">أُضيفت</dt>
                <dd className="mt-0.5 text-sm font-semibold text-az-ink">
                  {preview.created_at
                    ? formatAbsoluteTime(preview.created_at)
                    : "—"}
                </dd>
              </div>
            </dl>

            <div className="border-t border-az-line pt-3">
              {!preview.filename ? (
                <p className="text-xs text-az-muted">
                  لا يوجد ملف مرفق بهذه المادة.
                </p>
              ) : fileLoading ? (
                <p className="flex items-center gap-2 text-xs text-az-muted">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  جارٍ تجهيز رابط الملف…
                </p>
              ) : fileError ? (
                <p
                  role="alert"
                  className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
                >
                  {fileError}
                </p>
              ) : fileUrl ? (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-10 items-center justify-center rounded-az-sm bg-az-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-az-navy-mid"
                >
                  فتح الملف
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
