// AI question generation for teacher assessments.
// Returns drafts only. Nothing is saved until the teacher reviews and adds
// each question through the existing assessment_save_question RPC.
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

type RequestBody = {
  examId?: number;
  topic?: string;
  count?: number;
  questionType?: "mixed" | "mcq" | "multi" | "truefalse" | "essay";
  difficulty?: "easy" | "medium" | "hard";
};

type GeneratedQuestion = {
  type: "mcq" | "multi" | "truefalse" | "essay";
  text: string;
  options: string[];
  correctIndex: number | null;
  correctIndices: number[];
  points: number;
};

function extractArray(text: string): unknown[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalize(
  raw: unknown,
  requestedType: NonNullable<RequestBody["questionType"]>,
): GeneratedQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const type = String(row.type ?? "").trim() as GeneratedQuestion["type"];
  if (!["mcq", "multi", "truefalse", "essay"].includes(type)) return null;
  if (requestedType !== "mixed" && type !== requestedType) return null;

  const text = String(row.text ?? "").trim().slice(0, 3000);
  if (!text) return null;

  if (type === "essay") {
    return {
      type,
      text,
      options: [],
      correctIndex: null,
      correctIndices: [],
      points: 1,
    };
  }

  const options = Array.isArray(row.options)
    ? row.options.map((option) => String(option ?? "").trim()).filter(Boolean)
    : [];

  if (type === "truefalse") {
    const correct = Number(row.correctIndex);
    return {
      type,
      text,
      options: ["صح", "خطأ"],
      correctIndex: correct === 1 ? 1 : 0,
      correctIndices: [],
      points: 1,
    };
  }

  if (options.length < 2 || options.length > 6) return null;

  if (type === "multi") {
    const indices = Array.isArray(row.correctIndices)
      ? row.correctIndices
          .map((value) => Number(value))
          .filter(
            (value) =>
              Number.isInteger(value) && value >= 0 && value < options.length,
          )
      : [];
    if (indices.length === 0) return null;
    return {
      type,
      text,
      options,
      correctIndex: null,
      correctIndices: [...new Set(indices)].sort((a, b) => a - b),
      points: 1,
    };
  }

  const correct = Number(row.correctIndex);
  if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) {
    return null;
  }
  return {
    type,
    text,
    options,
    correctIndex: correct,
    correctIndices: [],
    points: 1,
  };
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

  const examId = Number(body.examId);
  const topic = String(body.topic ?? "").trim();
  const count = Number(body.count);
  const questionType = body.questionType ?? "mixed";
  const difficulty = body.difficulty ?? "medium";

  if (
    !Number.isInteger(examId) ||
    examId <= 0 ||
    !topic ||
    topic.length > 1000 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 10 ||
    !["mixed", "mcq", "multi", "truefalse", "essay"].includes(questionType) ||
    !["easy", "medium", "hard"].includes(difficulty)
  ) {
    return reply({ ok: false, error: "invalid_request" }, 400);
  }

  const { data: quotaData, error: quotaError } = await supabase.rpc(
    "ai_generation_quota",
    { p_exam_id: examId },
  );
  if (quotaError) {
    return reply({ ok: false, error: "quota_unavailable" }, 500);
  }
  const quota = (quotaData as {
    ok?: boolean;
    error?: string;
    data?: { allowed?: boolean; remaining?: number; limit?: number };
  } | null) ?? {};
  if (quota.ok === false) {
    return reply({ ok: false, error: quota.error ?? "not_allowed" }, 403);
  }
  if (quota.data?.allowed !== true) {
    return reply({ ok: false, error: "quota_exceeded" }, 429);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("AI_API_KEY");
  if (!apiKey) {
    return reply({ ok: false, error: "ai_not_configured" }, 503);
  }
  const model = Deno.env.get("AI_MODEL") ?? "gemini-1.5-flash";

  const difficultyLabel =
    difficulty === "easy"
      ? "سهل"
      : difficulty === "hard"
        ? "متقدم"
        : "متوسط";
  const typeLabel =
    questionType === "mixed"
      ? "مزيج من mcq و truefalse و essay"
      : questionType;

  const prompt = `أنت مصمم أسئلة أكاديمية لقسم الشريعة والقانون.
أنشئ ${count} سؤالًا بالعربية عن الموضوع التالي: "${topic}".
المستوى: ${difficultyLabel}. النوع المطلوب: ${typeLabel}.
أعد فقط مصفوفة JSON صالحة بلا أي شرح أو Markdown. كل عنصر بالشكل:
{"type":"mcq|multi|truefalse|essay","text":"نص السؤال","options":["..."],"correctIndex":0,"correctIndices":[0,1],"points":1}
القواعد:
- mcq: options من 2 إلى 4، correctIndex رقم صالح.
- multi: options من 2 إلى 4، correctIndices أرقام صالحة.
- truefalse: correctIndex 0 للصح أو 1 للخطأ، ويمكن حذف options.
- essay: options فارغة وcorrectIndex null.
- اجعل points دائمًا 1.
- لا تكرر الأسئلة، وتأكد من دقة المعلومات القانونية.`;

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
            temperature: 0.4,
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

  const questions = extractArray(text)
    .map((item) => normalize(item, questionType))
    .filter((item): item is GeneratedQuestion => item !== null)
    .slice(0, count);

  if (questions.length === 0) {
    return reply({ ok: false, error: "no_questions" }, 502);
  }

  const { data: recordData } = await supabase.rpc("ai_record_generation", {
    p_exam_id: examId,
    p_question_count: questions.length,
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
    questions,
    quota: {
      used: record.data?.used ?? 0,
      limit: record.data?.limit ?? quota.data?.limit ?? 0,
      remaining: record.data?.remaining ?? 0,
    },
  });
});
