import Link from "next/link";
import { ArrowRight, LockKeyhole, Scale } from "lucide-react";

export default function LoginPlaceholder() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.14),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] px-5 py-10 text-white">
      <section className="w-full max-w-md rounded-[26px] border border-white/12 bg-white/[0.07] p-6 shadow-2xl backdrop-blur-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
            <Scale className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-lg font-bold">أكاديمية آل الزين</h1>
            <p className="text-xs text-white/50">تسجيل الدخول</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/65">
          <div className="flex items-center gap-2 font-semibold text-white/80">
            <LockKeyhole className="h-4 w-4 text-az-gold-light" />
            الصفحة قيد التركيب
          </div>
          <p className="mt-2 leading-7">
            سيتم نقل نموذج الدخول وربطه بـ Supabase في المرحلة التالية.
          </p>
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white/80"
        >
          <ArrowRight className="h-4 w-4" />
          العودة للرئيسية
        </Link>
      </section>
    </main>
  );
}
