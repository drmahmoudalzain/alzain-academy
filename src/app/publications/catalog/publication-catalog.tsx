"use client";

import {
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  FileText,
  Loader2,
  Scale,
  SearchX,
  UserRound,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { formatCount, formatDate } from "@/lib/owner/format";
import { PORTALS } from "@/lib/portals";
import {
  fetchPublicationCatalog,
  type CatalogPublication,
} from "@/lib/shared/publications";

const PAGE_SIZE = 24;

function splitKeywords(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(/[,،;]+/)
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function excerpt(item: CatalogPublication): string {
  const text = item.abstract_ar || item.abstract_en || "";
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized.length > 220
    ? `${normalized.slice(0, 220)}…`
    : normalized;
}

export function PublicationCatalog() {
  const router = useRouter();
  const { profile } = useAuth();
  const portalKey = portalKeyFor(profile?.role, profile?.platform_id);
  const homeHref = portalKey ? PORTALS[portalKey].homeHref : "/";
  const homeLabel = portalKey ? "بوابتي" : "الرئيسية";
  const loginHref = portalKey ? homeHref : "/login/";
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<CatalogPublication[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<CatalogPublication | null>(null);
  const [citationCopied, setCitationCopied] = useState(false);

  const loadFirst = useCallback(async (term: string) => {
    setStatus("loading");
    try {
      const page = await fetchPublicationCatalog({
        search: term,
        limit: PAGE_SIZE,
        offset: 0,
      });
      setRows(page.rows);
      setTotal(page.total);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const page = await fetchPublicationCatalog({
          limit: PAGE_SIZE,
          offset: 0,
        });
        if (!active) return;
        setRows(page.rows);
        setTotal(page.total);
        setStatus("ready");
      } catch {
        if (!active) return;
        setStatus("error");
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = searchInput.trim();
    setQuery(term);
    void loadFirst(term);
  }

  async function loadMore() {
    if (loadingMore || rows.length >= total) return;
    setLoadingMore(true);
    try {
      const page = await fetchPublicationCatalog({
        search: query,
        limit: PAGE_SIZE,
        offset: rows.length,
      });
      setRows((current) => [...current, ...page.rows]);
      setTotal(page.total);
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    } finally {
      setLoadingMore(false);
    }
  }

  function openItem(item: CatalogPublication) {
    setSelected(item);
    setCitationCopied(false);
  }

  async function copyCitation(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCitationCopied(true);
    } catch {
      setCitationCopied(false);
    }
  }

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(homeHref);
  }

  return (
    <div className="min-h-dvh bg-az-bg">
      <header className="border-b border-white/10 bg-az-navy-deep text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href={homeHref} className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-az-md border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold leading-tight">
                أكاديمية آل الزين
              </span>
              <span className="block text-[11px] text-white/55">
                للعلوم القانونية والعدلية
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={goBack}
              className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              رجوع
            </button>
            <Link
              href={homeHref}
              className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              {homeLabel}
            </Link>
            <Link
              href={loginHref}
              className="rounded-full bg-az-gold px-3 py-1.5 text-az-navy-deep transition-colors hover:bg-az-gold-light"
            >
              {portalKey ? "الدخول إلى بوابتي" : "تسجيل الدخول"}
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.18),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-[11px] font-semibold text-az-gold-light">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            النشر العلمي
          </span>
          <h1 className="mt-4 text-3xl font-bold leading-[1.3] sm:text-4xl">
            الكتالوج العلمي
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-8 text-white/65">
            الأبحاث التي تمّت مراجعتها وقبولها ونشرها في الأكاديمية. ابحث
            بالعنوان أو الكلمات المفتاحية أو اسم المؤلف.
          </p>

          <form
            onSubmit={applySearch}
            className="mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row"
          >
            <SearchInput
              label="بحث في الكتالوج العلمي"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="ابحث بعنوان البحث، كلمة مفتاحية، أو اسم المؤلف…"
              className="border-white/15 bg-white/95"
            />
            <Button type="submit" variant="gold" className="shrink-0">
              بحث
            </Button>
          </form>

          <p className="mt-4 text-[11px] text-white/50">
            {status === "ready"
              ? `${formatCount(total)} بحث منشور${
                  query ? ` يطابق «${query}»` : ""
                }`
              : "جارٍ تحميل الكتالوج…"}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {status === "loading" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="rounded-az-md border border-az-line bg-az-surface p-5 shadow-az-sm"
              >
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="mt-2 h-3 w-1/3" />
                <Skeleton className="mt-4 h-16 w-full" />
              </div>
            ))}
          </div>
        ) : status === "error" ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل الكتالوج العلمي"
            description="تحقّق من الاتصال ثم أعد المحاولة."
            action={
              <Button variant="outline" onClick={() => void loadFirst(query)}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={query ? SearchX : FileText}
            title={query ? "لا توجد نتائج مطابقة" : "لا توجد أبحاث منشورة بعد"}
            description={
              query
                ? "جرّب كلمة بحث مختلفة أو امسح كلمة البحث."
                : "ستظهر هنا الأبحاث بعد قبولها ونشرها من إدارة التحكيم."
            }
            action={
              query ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setQuery("");
                    void loadFirst("");
                  }}
                >
                  مسح البحث
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <ul className="grid gap-4 md:grid-cols-2">
              {rows.map((item) => {
                const keywords = splitKeywords(item.keywords);
                return (
                  <li
                    key={item.id}
                    className="flex flex-col rounded-az-md border border-az-line bg-az-surface p-5 shadow-az-sm transition-shadow hover:shadow-az-md"
                  >
                    <h2 className="text-base font-bold leading-7 text-az-ink">
                      {item.title}
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-az-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {item.author_name}
                        {item.author_position
                          ? ` — ${item.author_position}`
                          : ""}
                      </span>
                      {item.published_at ? (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {formatDate(item.published_at)}
                        </span>
                      ) : null}
                      {item.volume || item.issue || item.pages ? (
                        <span>
                          {item.volume ? `المجلد ${item.volume}` : ""}
                          {item.issue ? ` · العدد ${item.issue}` : ""}
                          {item.pages ? ` · ص ${item.pages}` : ""}
                        </span>
                      ) : null}
                    </div>

                    {item.doi ? (
                      <a
                        href={`https://doi.org/${item.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="mt-1.5 inline-flex w-fit items-center gap-1 text-[11px] font-semibold text-az-info hover:underline"
                      >
                        DOI: {item.doi}
                      </a>
                    ) : null}

                    {excerpt(item) ? (
                      <p className="mt-3 flex-1 text-xs leading-6 text-az-muted">
                        {excerpt(item)}
                      </p>
                    ) : null}

                    {keywords.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {keywords.map((keyword) => (
                          <Pill key={keyword} tone="neutral" size="sm">
                            {keyword}
                          </Pill>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-az-line pt-3">
                      <span className="text-[10px] font-semibold text-az-muted">
                        بحث مُحكَّم ومنشور
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openItem(item)}
                      >
                        <FileText
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        قراءة الملخص
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {rows.length < total ? (
              <div className="mt-6 flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  aria-busy={loadingMore}
                >
                  {loadingMore ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  عرض المزيد ({formatCount(total - rows.length)})
                </Button>
              </div>
            ) : null}
          </>
        )}
      </main>

      <footer className="border-t border-az-line bg-az-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-[11px] text-az-muted sm:px-8">
          <span>أكاديمية آل الزين للعلوم القانونية والعدلية</span>
          <Link href={loginHref} className="font-semibold hover:text-az-ink">
            {portalKey ? "الدخول إلى بوابتي" : "الدخول إلى المنصة"}
          </Link>
        </div>
      </footer>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title || "ملخص البحث"}
        description={
          selected
            ? `${selected.author_name}${
                selected.author_position
                  ? ` — ${selected.author_position}`
                  : ""
              }${
                selected.published_at
                  ? ` · نُشر في ${formatDate(selected.published_at)}`
                  : ""
              }`
            : undefined
        }
        size="lg"
      >
        {selected ? (
          <div className="space-y-5">
            {selected.abstract_ar ? (
              <section>
                <h3 className="text-xs font-bold text-az-ink">الملخص العربي</h3>
                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-7 text-az-muted">
                  {selected.abstract_ar}
                </p>
              </section>
            ) : null}

            {selected.abstract_en ? (
              <section>
                <h3 className="text-xs font-bold text-az-ink">
                  Abstract (EN)
                </h3>
                <p
                  dir="ltr"
                  className="mt-1.5 whitespace-pre-wrap text-left text-xs leading-7 text-az-muted"
                >
                  {selected.abstract_en}
                </p>
              </section>
            ) : null}

            {!selected.abstract_ar && !selected.abstract_en ? (
              <p className="text-xs leading-7 text-az-muted">
                لم يُرفق ملخص لهذا البحث.
              </p>
            ) : null}

            {splitKeywords(selected.keywords).length > 0 ? (
              <section>
                <h3 className="text-xs font-bold text-az-ink">
                  الكلمات المفتاحية
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {splitKeywords(selected.keywords).map((keyword) => (
                    <Pill key={keyword} tone="info" size="sm">
                      {keyword}
                    </Pill>
                  ))}
                </div>
              </section>
            ) : null}

            {selected.doi ||
            selected.volume ||
            selected.issue ||
            selected.pages ? (
              <section>
                <h3 className="text-xs font-bold text-az-ink">
                  بيانات النشر
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-az-muted">
                  {selected.doi ? (
                    <a
                      href={`https://doi.org/${selected.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="font-semibold text-az-info hover:underline"
                    >
                      DOI: {selected.doi}
                    </a>
                  ) : null}
                  {selected.volume ? (
                    <span>المجلد {selected.volume}</span>
                  ) : null}
                  {selected.issue ? <span>العدد {selected.issue}</span> : null}
                  {selected.pages ? (
                    <span>الصفحات {selected.pages}</span>
                  ) : null}
                </div>
              </section>
            ) : null}

            {selected.citation ? (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-az-ink">
                    الاقتباس الببليوغرافي
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void copyCitation(selected.citation)}
                  >
                    {citationCopied ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {citationCopied ? "تم النسخ" : "نسخ الاقتباس"}
                  </Button>
                </div>
                <p className="mt-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs leading-6 text-az-ink">
                  {selected.citation}
                </p>
              </section>
            ) : null}

            <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
              هذا البحث منشور في الأكاديمية بعد اجتياز التحكيم. استخدم الاقتباس
              الببليوغرافي أعلاه عند الإشارة إليه.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
