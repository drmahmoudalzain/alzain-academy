import { getSupabaseClient, supabaseEnv } from "@/lib/supabase";

export type EssayGradeSuggestion = {
  points: number;
  feedback: string;
  confidence: "low" | "medium" | "high";
};

export type EssaySuggestionResult =
  | {
      ok: true;
      suggestion: EssayGradeSuggestion;
      remaining: number;
    }
  | { ok: false; error: string; configured: boolean };

function messageFor(error: string): { error: string; configured: boolean } {
  switch (error) {
    case "ai_not_configured":
      return {
        error:
          "اقتراحات التصحيح بالذكاء الاصطناعي غير مفعّلة. أضف مفتاح GEMINI_API_KEY.",
        configured: false,
      };
    case "quota_exceeded":
      return {
        error: "استنفدت حصة اقتراحات التصحيح اليومية. حاول غدًا.",
        configured: true,
      };
    case "not_allowed":
      return {
        error: "ليست لديك صلاحية تصحيح هذه المحاولة.",
        configured: true,
      };
    case "empty_answer":
      return {
        error: "لا توجد إجابة مقالية لتحليلها.",
        configured: true,
      };
    case "attempt_not_submitted":
      return {
        error: "لا يمكن اقتراح تصحيح لمحاولة لم تُسلّم.",
        configured: true,
      };
    case "question_not_found":
      return {
        error: "السؤال المقالي غير موجود في هذه المحاولة.",
        configured: true,
      };
    case "provider_error":
    case "provider_unreachable":
      return {
        error: "تعذّر الوصول إلى مزود الذكاء الاصطناعي. حاول لاحقًا.",
        configured: true,
      };
    case "no_suggestion":
      return {
        error: "لم يُرجع المزود اقتراحًا صالحًا. حاول مرة أخرى.",
        configured: true,
      };
    default:
      return {
        error: "تعذّر توليد اقتراح التصحيح. حاول مرة أخرى.",
        configured: true,
      };
  }
}

export async function suggestEssayGrade(input: {
  attemptId: number;
  questionId: number;
}): Promise<EssaySuggestionResult> {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    return {
      ok: false,
      error: "انتهت جلستك، سجّل الدخول من جديد.",
      configured: true,
    };
  }

  let response: Response;
  try {
    response = await fetch(
      `${supabaseEnv.url}/functions/v1/ai-suggest-essay-grade`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseEnv.anonKey,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      },
    );
  } catch {
    return {
      ok: false,
      error: "تعذّر الاتصال بخدمة الاقتراحات. تحقّق من اتصالك.",
      configured: true,
    };
  }

  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    suggestion?: {
      points?: number;
      feedback?: string;
      confidence?: string;
    };
    quota?: { remaining?: number };
  } | null;

  if (!response.ok || body?.ok !== true) {
    const mapped = messageFor(String(body?.error ?? ""));
    return { ok: false, ...mapped };
  }

  const points = Number(body.suggestion?.points);
  if (!Number.isFinite(points)) {
    return {
      ok: false,
      error: "لم تُرجع الخدمة اقتراحًا صالحًا. حاول مرة أخرى.",
      configured: true,
    };
  }

  const confidenceRaw = String(body.suggestion?.confidence ?? "medium");
  const confidence: EssayGradeSuggestion["confidence"] =
    confidenceRaw === "low" || confidenceRaw === "high"
      ? confidenceRaw
      : "medium";

  return {
    ok: true,
    suggestion: {
      points,
      feedback: String(body.suggestion?.feedback ?? "").trim(),
      confidence,
    },
    remaining: Number(body.quota?.remaining ?? 0) || 0,
  };
}
