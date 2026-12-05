import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "تسجيل الدخول — أكاديمية آل الزين",
  description:
    "تسجيل الدخول إلى بوابات أكاديمية آل الزين للعلوم القانونية والعدلية.",
};

const portals = [
  "المالك والإدارة",
  "الأساتذة",
  "المساعدون الإداريون",
  "الطلاب",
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
        <section className="hidden lg:block">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-az-md border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
              <Scale className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold leading-tight">أكاديمية آل الزين</p>
              <p className="text-xs text-white/55">
                للعلوم القانونية والعدلية
              </p>
            </div>
          </div>

          <p className="mt-10 text-4xl font-bold leading-[1.3]">
            بوابة واحدة.
            <span className="block text-az-gold-light">
              لكل أدوار الأكاديمية.
            </span>
          </p>
          <p className="mt-4 max-w-md text-sm leading-8 text-white/60">
            سجّل الدخول برمز المنصة للوصول إلى لوحة المالك أو بوابة الأستاذ أو
            المساعد الإداري أو الطالب، حسب صلاحيات حسابك.
          </p>

          <ul className="mt-8 grid max-w-md grid-cols-2 gap-2 text-xs text-white/55">
            {portals.map((portal) => (
              <li
                key={portal}
                className="rounded-az-sm border border-white/10 bg-white/5 px-3 py-2"
              >
                {portal}
              </li>
            ))}
          </ul>
        </section>

        <div className="mx-auto w-full max-w-md">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
