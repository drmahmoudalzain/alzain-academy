"use client";

import { ArrowRight, Bell, Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type TopbarProps = {
  title: string;
  subtitle?: string;
  backHref?: string;
  actions?: ReactNode;
  menuOpen: boolean;
  onMenuClick: () => void;
  notificationCount?: number;
};

export function Topbar({
  title,
  subtitle,
  backHref,
  actions,
  menuOpen,
  onMenuClick,
  notificationCount = 0,
}: TopbarProps) {
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      if (!notificationsRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notificationsOpen]);

  const goBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(backHref ?? "/");
    }
  };

  return (
    <header className="sticky top-0 z-10 border-b border-az-line bg-az-surface/95 backdrop-blur print:hidden">
      <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          id="shell-menu-button"
          onClick={onMenuClick}
          aria-label="فتح القائمة"
          aria-expanded={menuOpen}
          aria-controls="app-sidebar-mobile"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-az-sm border border-az-line text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {backHref ? (
          <button
            type="button"
            onClick={goBack}
            aria-label="رجوع"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-az-sm border border-az-line text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-az-ink">{title}</h1>
          {subtitle ? (
            <p className="truncate text-xs text-az-muted">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actions}

          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((open) => !open)}
              aria-label={
                notificationCount > 0
                  ? `الإشعارات (${notificationCount} غير مقروء)`
                  : "الإشعارات"
              }
              aria-haspopup="dialog"
              aria-expanded={notificationsOpen}
              className="relative grid h-9 w-9 place-items-center rounded-az-sm border border-az-line text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
            >
              <Bell className="h-4 w-4" />
              {notificationCount > 0 ? (
                <span className="absolute -top-1 -end-1 grid h-4 min-w-4 place-items-center rounded-full bg-az-danger px-1 text-[10px] font-bold leading-none text-white">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              ) : null}
            </button>

            {notificationsOpen ? (
              <div
                role="dialog"
                aria-label="الإشعارات"
                className="absolute end-0 top-full z-20 mt-2 w-72 rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-md"
              >
                <div className="flex items-center justify-between border-b border-az-line pb-2">
                  <p className="text-sm font-bold text-az-ink">الإشعارات</p>
                  <span className="text-[11px] text-az-muted">
                    {notificationCount > 0
                      ? `${notificationCount} غير مقروء`
                      : "لا جديد"}
                  </span>
                </div>
                <p className="py-6 text-center text-xs text-az-muted">
                  لا توجد إشعارات جديدة.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
