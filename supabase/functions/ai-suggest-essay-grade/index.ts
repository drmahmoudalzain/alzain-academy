// AI essay grading suggestion.
// The suggestion is advisory only. It never writes a grade; the teacher must
// review it and save through teacher_grade_essay.
//
// Required secret: GEMINI_API_KEY (or AI_API_KEY)
// Optional: AI_MODEL (default gemini-1.5-flash)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

type RequestBody = { attemptId?: number; questionId?: number };

type Suggestion = {
  points: number;
  feedback: string;
  confidence: "low" | "medium" | "high";
};

function extractObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }
  if (request.method !== "POST") {
    return reply({ ok: false, error: "method_not_allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const authHeader = request.headers.get("Authorization") ?? "";
  if (!supabaseUrl || !anonKey || !authHeader) {
    return reply({ ok: false, error: "not_authenticated" }, 401);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });

  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return reply({ ok: false, error: "invalid_request" }, 400);
  }

  const attemptId = Number(body.attemptId);
  const questionId = Number(body.questionId);
  if (
    !Number.isInteger(attemptId) ||
    attemptId <= 0 ||
    !Number.isInteger(questionId) ||
    questionId <= 0
  ) {
    return reply({ ok: false, error: "invalid_request" }, 400);
  }

  const { data: quotaData, error: quotaError } = await supabase.rpc(
    "ai_essay_review_quota",
    { p_attempt_id: attemptId, p_question_id: questionId },
  );
  if (quotaError) {
    return reply({ ok: false, error: "quota_unavailable" }, 500);
  }
  const quota = (quotaData as {
    ok?: boolean;
    error?: string;
    data?: { allowed?: boolean; limit?: number; remaining?: number };
  } | null) ?? {};
  if (quota.ok === false) {
    return reply({ ok: false, error: quota.error ?? "not_allowed" }, 403);
  }
  if (quota.data?.allowed !== true) {
    return reply({ ok: false, error: "quota_exceeded" }, 429);
  }

  const { data: contextData, error: contextError } = await supabase.rpc(
    "ai_essay_review_context",
    { p_attempt_id: attemptId, p_question_id: questionId },
  );
  if (contextError) {
    return reply({ ok: false, error: "context_unavailable" }, 500);
  }
  const context = (contextData as {
    ok?: boolean;
    error?: string;
    data?: {
      question_text?: string;
      answer_text?: string | null;
      max_points?: number;
      course_title?: string;
      exam_title?: string;
    };
  } | null) ?? {};
  if (context.ok === false || !context.data) {
    return reply({ ok: false, error: context.error ?? "not_found" }, 403);
  }

  const questionText = String(context.data.question_text ?? "").trim();
  const answerText = String(context.data.answer_text ?? "").trim();
  const maxPoints = Number(context.data.max_points ?? 0);

  if (!answerText) {
    return reply({ ok: false, error: "empty_answer" }, 400);
  }
  if (!questionText || !Number.isFinite(maxPoints) || maxPoints <= 0) {
    return reply({ ok: false, error: "context_unavailable" }, 500);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("AI_API_KEY");
  if (!apiKey) {
    return reply({ ok: false, error: "ai_not_configured" }, 503);
  }
  const model = Deno.env.get("AI_MODEL") ?? "gemini-1.5-flash";

  const prompt = `أنت مصحح أكاديمي لقسم الشريعة والقانون.
قيّم إجابة الطالب التالية تقييمًا مبدئيًا.
المقرر: ${context.data.course_title ?? ""}
الاختبار: ${context.data.exam_title ?? ""}
السؤال: ${questionText}
الدرجة القصوى: ${maxPoints}
إجابة الطالب:
"""
${answerText.slice(0, 6000)}
"""
أعد فقط كائن JSON صالحًا بلا شرح أو Markdown:
{"points": 0, "feedback": "تعليل موجز بالعربية", "confidence": "low|medium|high"}
القواعد:
- points رقم بين 0 و ${maxPoints}.
- feedback لا يتجاوز 700 حرف، واذكر سبب الدرجة بإيجاز.
- confidence تقديرك لثقتك في الاقتراح.
- لا تعتمد الدرجة نهائيًا؛ هذا اقتراح يحتاج مراجعة بشرية.`;

  let providerResponse: Response;
  try {
    providerResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 512,
            responseMimeType: "application/json",
          },
        }),
      },
    );
  } catch {
    return reply({ ok: false, error: "provider_unreachable" }, 502);
  }

  if (!providerResponse.ok) {
    return reply({ ok: false, error: "provider_error" }, 502);
  }

  const providerBody = (await providerResponse.json().catch(() => null)) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  } | null;

  const text =
    providerBody?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("") ?? "";
  const parsed = extractObject(text);
  if (!parsed) {
    return reply({ ok: false, error: "no_suggestion" }, 502);
  }

  const rawPoints = Number(parsed.points);
  if (!Number.isFinite(rawPoints)) {
    return reply({ ok: false, error: "no_suggestion" }, 502);
  }
  const points = Math.max(0, Math.min(maxPoints, Math.round(rawPoints * 2) / 2));
  const feedback = String(parsed.feedback ?? "").trim().slice(0, 1000);
  const confidenceRaw = String(parsed.confidence ?? "medium");
  const confidence: Suggestion["confidence"] =
    confidenceRaw === "low" || confidenceRaw === "high"
      ? confidenceRaw
      : "medium";

  const suggestion: Suggestion = { points, feedback, confidence };

  const { data: recordData } = await supabase.rpc("ai_essay_review_record", {
    p_attempt_id: attemptId,
    p_question_id: questionId,
  });
  const record = (recordData as {
    ok?: boolean;
    error?: string;
    data?: { used?: number; limit?: number; remaining?: number };
  } | null) ?? {};
  if (record.ok === false) {
    return reply({ ok: false, error: record.error ?? "quota_exceeded" }, 429);
  }

  return reply({
    ok: true,
    suggestion,
    quota: {
      used: record.data?.used ?? 0,
      limit: record.data?.limit ?? quota.data?.limit ?? 0,
      remaining: record.data?.remaining ?? 0,
    },
  });
});
