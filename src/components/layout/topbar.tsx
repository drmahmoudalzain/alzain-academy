import { ArrowRight, Menu } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type TopbarProps = {
  title: string;
  subtitle?: string;
  backHref?: string;
  actions?: ReactNode;
  menuOpen: boolean;
  onMenuClick: () => void;
};

export function Topbar({
  title,
  subtitle,
  backHref,
  actions,
  menuOpen,
  onMenuClick,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-az-line bg-az-surface/95 backdrop-blur">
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
          <Link
            href={backHref}
            aria-label="رجوع"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-az-sm border border-az-line text-az-muted transition-colors hover:bg-az-subtle hover:text-az-ink"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : null}

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-az-ink">{title}</h1>
          {subtitle ? (
            <p className="truncate text-xs text-az-muted">{subtitle}</p>
          ) : null}
        </div>

        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
