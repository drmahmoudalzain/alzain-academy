import {
  Bell,
  BookOpen,
  CircleHelp,
  Library,
  MessageSquare,
  Sparkles,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { PORTALS, type PortalKey } from "@/lib/portals";

type PortalHomeProps = {
  portal: PortalKey;
};

const LINKS = [
  {
    label: "الإشعارات",
    description: "متابعة إشعارات المنصة والمقررات.",
    href: "/notifications",
    icon: Bell,
  },
  {
    label: "المنتدى",
    description: "المشاركة في النقاش العام مع أعضاء المنصة.",
    href: "/forum",
    icon: MessageSquare,
  },
  {
    label: "المساعد الذكي",
    description: "الاستعانة بالمساعد في المهام الأكاديمية.",
    href: "/ai-assistant",
    icon: Sparkles,
  },
  {
    label: "المكتبة",
    description: "تصفح مواد المكتبة والملفات المتاحة.",
    href: "/library",
    icon: Library,
  },
  {
    label: "الكتالوج العلمي",
    description: "الأبحاث المنشورة والملخصات والاقتباسات.",
    href: "/publications/catalog",
    icon: BookOpen,
  },
  {
    label: "حسابي",
    description: "بيانات الحساب وإعدادات الأمان.",
    href: "/account",
    icon: UserRound,
  },
  {
    label: "دليل المستخدم",
    description: "شرح البوابات والصلاحيات والتقييم.",
    href: "/guide",
    icon: CircleHelp,
  },
];

export function PortalHome({ portal }: PortalHomeProps) {
  const config = PORTALS[portal];

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-az-xl border border-az-gold/25 bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-az-lg sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full bg-az-gold/10 blur-2xl"
        />
        <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
          {config.label}
        </span>
        <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{config.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
          {config.description}
        </p>
      </section>

      <section aria-labelledby="assistant-links" className="space-y-3">
        <div>
          <h3 id="assistant-links" className="text-sm font-bold text-az-ink">
            روابط سريعة
          </h3>
          <p className="mt-1 text-xs text-az-muted">
            المساحات المتاحة للمساعد الإداري داخل المنصة.
          </p>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex h-full items-start gap-3 rounded-az-md border border-az-line bg-az-surface px-3 py-3 shadow-az-sm transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out motion-reduce:transition-none hover:-translate-y-px hover:border-az-gold/50 hover:bg-az-gold/5 hover:shadow-az-md active:translate-y-px active:shadow-none"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-dark">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-az-ink">
                      {link.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-5 text-az-muted">
                      {link.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-az-md border border-dashed border-az-line bg-az-subtle px-4 py-3 text-[11px] leading-6 text-az-muted">
        <strong className="text-az-ink">ملاحظة:</strong> الصلاحيات التفصيلية
        للمساعد الإداري تُدار من المالك، وتظهر وفق ما هو مسند للحساب.
      </section>
    </div>
  );
}
