import type { Metadata } from "next";
import {
  GraduationCap,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "تسجيل الدخول — أكاديمية آل الزين",
  description:
    "تسجيل الدخول إلى بوابات أكاديمية آل الزين للعلوم القانونية والعدلية.",
};

const portals = [
  {
    title: "المالك والإدارة",
    description: "صلاحيات كاملة",
    icon: ShieldCheck,
  },
  {
    title: "الأساتذة",
    description: "مقررات وتقييم",
    icon: GraduationCap,
  },
  {
    title: "المساعدون الإداريون",
    description: "متابعة يومية",
    icon: Scale,
  },
  {
    title: "الطلاب",
    description: "محاضرات ودرجات",
    icon: Users,
  },
];

export default function LoginPage() {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.16),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-24 top-10 h-72 w-72 rounded-full bg-az-gold/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -start-24 bottom-0 h-80 w-80 rounded-full bg-az-navy/60 blur-3xl"
      />

      <div className="relative mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <section className="relative hidden lg:block">
          <BrandMark
            size={420}
            decorative
            className="pointer-events-none absolute -end-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 opacity-[0.06]"
          />
          <div className="relative flex items-center gap-3">
            <BrandMark size={48} decorative priority className="h-12 w-12" />
            <div>
              <p className="font-semibold leading-tight">أكاديمية آل الزين</p>
              <p className="text-xs text-white/60">
                للعلوم القانونية والعدلية
              </p>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="relative mt-10 block h-px w-16 bg-az-gold/60"
          />
          <p className="relative mt-6 text-4xl font-bold leading-[1.3]">
            بوابة واحدة.
            <span className="block text-az-gold-light">
              لكل أدوار الأكاديمية.
            </span>
          </p>
          <p className="relative mt-4 max-w-md text-sm leading-8 text-white/65">
            سجّل الدخول برمز المنصة للوصول إلى لوحة المالك أو بوابة الأستاذ أو
            المساعد الإداري أو الطالب، حسب صلاحيات حسابك.
          </p>

          <ul className="relative mt-8 grid max-w-md grid-cols-2 gap-2 text-xs">
            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <li
                  key={portal.title}
                  className="flex items-start gap-2.5 rounded-az-md border border-white/10 bg-white/[0.05] px-3 py-3"
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-light">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-white/90">
                      {portal.title}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-white/55">
                      {portal.description}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>

          <p className="relative mt-6 inline-flex items-center gap-1.5 text-[11px] text-white/50">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            بيئة أكاديمية آمنة بصلاحيات محددة لكل دور
          </p>
        </section>

        <div className="mx-auto w-full max-w-md">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
