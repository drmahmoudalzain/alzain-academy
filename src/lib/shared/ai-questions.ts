import { getSupabaseClient, supabaseEnv } from "@/lib/supabase";
import type { QuestionType } from "@/lib/shared/assessments";

export type AiQuestionType = QuestionType | "mixed";
export type AiQuestionDifficulty = "easy" | "medium" | "hard";

export type GeneratedQuestion = {
  type: QuestionType;
  text: string;
  options: string[];
  correctIndex: number | null;
  correctIndices: number[];
  points: number;
};

export type AiGenerationResult =
  | {
      ok: true;
      questions: GeneratedQuestion[];
      remaining: number;
    }
  | { ok: false; error: string; configured: boolean };

const TYPE_SET = new Set<QuestionType>(["mcq", "multi", "truefalse", "essay"]);

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeQuestion(value: unknown): GeneratedQuestion | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const type = String(row.type ?? "") as QuestionType;
  if (!TYPE_SET.has(type)) return null;

  const text = String(row.text ?? "").trim();
  if (!text) return null;

  const options = Array.isArray(row.options)
    ? row.options.map((option) => String(option ?? "").trim()).filter(Boolean)
    : [];

  const correctIndices = Array.isArray(row.correctIndices)
    ? row.correctIndices
        .map((item) => Number(item))
        .filter((item) => Number.isInteger(item) && item >= 0)
    : [];

  return {
    type,
    text,
    options,
    correctIndex: numberOrNull(row.correctIndex),
    correctIndices,
    points: 1,
  };
}

function messageFor(error: string): { error: string; configured: boolean } {
  switch (error) {
    case "ai_not_configured":
      return {
        error:
          "توليد الأسئلة بالذكاء الاصطناعي غير مُفعّل. أضف مفتاح GEMINI_API_KEY في إعدادات الدوال.",
        configured: false,
      };
    case "quota_exceeded":
      return {
        error: "استنفدت حصة التوليد اليومية. حاول غدًا.",
        configured: true,
      };
    case "not_allowed":
      return {
        error: "ليست لديك صلاحية توليد أسئلة لهذا التقييم.",
        configured: true,
      };
    case "no_questions":
      return {
        error: "لم يُرجع المزود أسئلة صالحة. جرّب موضوعًا أو نوعًا آخر.",
        configured: true,
      };
    case "provider_error":
    case "provider_unreachable":
      return {
        error: "تعذّر الوصول إلى مزود الذكاء الاصطناعي. حاول لاحقًا.",
        configured: true,
      };
    case "invalid_request":
      return {
        error: "بيانات التوليد غير صالحة. راجع الموضوع وعدد الأسئلة.",
        configured: true,
      };
    default:
      return {
        error: "تعذّر توليد الأسئلة. حاول مرة أخرى.",
        configured: true,
      };
  }
}

export async function generateAiQuestions(input: {
  examId: number;
  topic: string;
  count: number;
  questionType: AiQuestionType;
  difficulty: AiQuestionDifficulty;
}): Promise<AiGenerationResult> {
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
      `${supabaseEnv.url}/functions/v1/ai-generate-questions`,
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
      error: "تعذّر الاتصال بخدمة التوليد. تحقّق من اتصالك.",
      configured: true,
    };
  }

  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    questions?: unknown[];
    quota?: { remaining?: number };
  } | null;

  if (!response.ok || body?.ok !== true) {
    const mapped = messageFor(String(body?.error ?? ""));
    return { ok: false, ...mapped };
  }

  const questions = Array.isArray(body.questions)
    ? body.questions
        .map(normalizeQuestion)
        .filter((question): question is GeneratedQuestion => question !== null)
    : [];

  if (questions.length === 0) {
    return {
      ok: false,
      error: "لم تُرجع الخدمة أسئلة صالحة. حاول مرة أخرى.",
      configured: true,
    };
  }

  return {
    ok: true,
    questions,
    remaining: Number(body.quota?.remaining ?? 0) || 0,
  };
}
