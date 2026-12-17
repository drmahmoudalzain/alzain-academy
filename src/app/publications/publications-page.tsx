"use client";

import {
  BadgeCheck,
  BarChart3,
  BookOpen,
  CalendarClock,
  Eye,
  FileSearch,
  FileText,
  Gavel,
  History,
  Loader2,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  UserCog,
  Users,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  AXIS_LABELS,
  SCORE_AXES,
  assignReviewers,
  clearReviewerCredentials,
  createPublicationFileUrl,
  declarePublicationConflict,
  decidePublication,
  extendReviewDeadline,
  fetchMyPublications,
  fetchPublicationConflicts,
  fetchPublicationTimeline,
  fetchReviewBlob,
  fetchReviewQueue,
  fetchReviewerAssignments,
  fetchReviewerCandidates,
  reassignReviewer,
  recordReviewDecision,
  saveReviewerCredentials,
  setAnonymizedFile,
  setPublicationBibliographic,
  submitPublication,
  submitPublicationRevision,
  type MyPublication,
  type PublicationDecisionStatus,
  type PublicationTimelineEvent,
  type ReviewBlob,
  type ReviewQueueItem,
  type ReviewerAssignment,
  type ReviewerCandidate,
  type ReviewerConflict,
} from "@/lib/shared/publications";
import { OwnerReports } from "./owner-reports";

const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  submitted: { label: "مُقدَّم", tone: "info" },
  screening: { label: "فحص أولي", tone: "warning" },
  under_review: { label: "قيد التحكيم", tone: "info" },
  revisions: { label: "تعديلات", tone: "warning" },
  accepted: { label: "مقبول", tone: "success" },
  published: { label: "منشور", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
};

const FINAL_LABELS: Record<string, string> = {
  accepted: "مقبول",
  rejected: "مرفوض",
  revisions: "تعديلات جوهرية",
};

const RECOMMENDATIONS = [
  { value: "accept", label: "قبول دون تعديل" },
  { value: "minor", label: "قبول بتعديلات طفيفة" },
  { value: "major", label: "قبول بتعديلات جوهرية (إعادة تحكيم)" },
  { value: "reject", label: "رفض" },
];

function statusMeta(status: string | null): { label: string; tone: PillTone } {
  return status
    ? (STATUS_META[status] ?? { label: status, tone: "neutral" })
    : { label: "—", tone: "neutral" };
}

type Tab = "owner" | "reviewers" | "reviewer" | "author";

export function PublicationsPage() {
  const { profile } = useAuth();
  const isOwner = portalKeyFor(profile?.role, profile?.platform_id) === "owner";
  const isTeacher = profile?.role === "teacher";
  const [tab, setTab] = useState<Tab | null>(null);
  const activeTab: Tab = tab ?? (isOwner ? "owner" : "author");

  // ---------- owner ----------
  const [queue, setQueue] = useState<ReviewQueueItem[] | null>(null);
  const [queueError, setQueueError] = useState(false);
  const [candidates, setCandidates] = useState<ReviewerCandidate[]>([]);
  const [queueNotice, setQueueNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [assignTarget, setAssignTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [reviewer1, setReviewer1] = useState("");
  const [reviewer2, setReviewer2] = useState("");
  const [anonFile, setAnonFile] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [decisionStatus, setDecisionStatus] =
    useState<PublicationDecisionStatus>("accepted");
  const [decisionNote, setDecisionNote] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [credentialTarget, setCredentialTarget] =
    useState<ReviewerCandidate | null>(null);
  const [credentialRank, setCredentialRank] = useState("");
  const [credentialSpecialization, setCredentialSpecialization] = useState("");
  const [credentialBusy, setCredentialBusy] = useState(false);
  const [credentialError, setCredentialError] = useState<string | null>(null);
  const [reviewerNotice, setReviewerNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [conflicts, setConflicts] = useState<ReviewerConflict[] | null>(null);

  const [biblioTarget, setBiblioTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [biblioDoi, setBiblioDoi] = useState("");
  const [biblioVolume, setBiblioVolume] = useState("");
  const [biblioIssue, setBiblioIssue] = useState("");
  const [biblioPages, setBiblioPages] = useState("");
  const [biblioBusy, setBiblioBusy] = useState(false);
  const [biblioError, setBiblioError] = useState<string | null>(null);

  const [timelineTarget, setTimelineTarget] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const [timeline, setTimeline] = useState<PublicationTimelineEvent[] | null>(
    null,
  );
  const [timelineError, setTimelineError] = useState<string | null>(null);

  const [ownerView, setOwnerView] = useState<"queue" | "reports">("queue");
  const [deadlineDays, setDeadlineDays] = useState("30");

  const [extendTarget, setExtendTarget] = useState<ReviewQueueItem | null>(null);
  const [extendDays, setExtendDays] = useState("7");
  const [extendBusy, setExtendBusy] = useState(false);
  const [extendError, setExtendError] = useState<string | null>(null);

  const [reassignTarget, setReassignTarget] = useState<ReviewQueueItem | null>(
    null,
  );
  const [reassignSlot, setReassignSlot] = useState<"1" | "2">("1");
  const [reassignReviewerId, setReassignReviewerId] = useState("");
  const [reassignBusy, setReassignBusy] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);

  // ---------- reviewer ----------
  const [assignments, setAssignments] = useState<ReviewerAssignment[] | null>(
    null,
  );
  const [assignmentsError, setAssignmentsError] = useState(false);
  const [titles, setTitles] = useState<Record<number, string>>({});
  const [reviewNotice, setReviewNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [reviewTarget, setReviewTarget] = useState<ReviewerAssignment | null>(
    null,
  );
  const [blob, setBlob] = useState<ReviewBlob | null>(null);
  const [blobError, setBlobError] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [recommendation, setRecommendation] = useState("accept");
  const [notes, setNotes] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [conflictTarget, setConflictTarget] =
    useState<ReviewerAssignment | null>(null);
  const [conflictReason, setConflictReason] = useState("");
  const [conflictBusy, setConflictBusy] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  // ---------- author ----------
  const [myPublications, setMyPublications] = useState<MyPublication[] | null>(
    null,
  );
  const [myStatus, setMyStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [myNotice, setMyNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitTitle, setSubmitTitle] = useState("");
  const [submitAbstractAr, setSubmitAbstractAr] = useState("");
  const [submitAbstractEn, setSubmitAbstractEn] = useState("");
  const [submitKeywords, setSubmitKeywords] = useState("");
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [revisionTarget, setRevisionTarget] = useState<MyPublication | null>(
    null,
  );
  const [revisionNote, setRevisionNote] = useState("");
  const [revisionFile, setRevisionFile] = useState<File | null>(null);
  const [revisionBusy, setRevisionBusy] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  const loadAuthor = useCallback(async () => {
    setMyStatus("loading");
    try {
      const rows = await fetchMyPublications();
      setMyPublications(rows);
      setMyStatus("ready");
    } catch {
      setMyStatus("error");
    }
  }, []);

  const loadOwner = useCallback(async () => {
    try {
      const [queueData, candidateData] = await Promise.all([
        fetchReviewQueue(),
        fetchReviewerCandidates(),
      ]);
      setQueue(queueData);
      setCandidates(candidateData);
      setQueueError(false);
    } catch {
      setQueue([]);
      setQueueError(true);
    }
  }, []);

  const loadReviewer = useCallback(async () => {
    try {
      const data = await fetchReviewerAssignments();
      setAssignments(data);
      setAssignmentsError(false);

      const entries = await Promise.allSettled(
        data.map(async (assignment) => {
          const packet = await fetchReviewBlob(assignment.publication_id);
          return [assignment.publication_id, packet.title] as const;
        }),
      );

      const map: Record<number, string> = {};
      for (const entry of entries) {
        if (entry.status === "fulfilled") {
          map[entry.value[0]] = entry.value[1];
        }
      }
      setTitles(map);
    } catch {
      setAssignments([]);
      setAssignmentsError(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (isOwner) {
      void Promise.all([fetchReviewQueue(), fetchReviewerCandidates()])
        .then(([queueData, candidateData]) => {
          if (!active) return;
          setQueue(queueData);
          setCandidates(candidateData);
          setQueueError(false);
        })
        .catch(() => {
          if (!active) return;
          setQueue([]);
          setQueueError(true);
        });
    }

    if (isTeacher) {
      void fetchMyPublications()
        .then((rows) => {
          if (!active) return;
          setMyPublications(rows);
          setMyStatus("ready");
        })
        .catch(() => {
          if (!active) return;
          setMyStatus("error");
        });
    }

    if (isTeacher) {
      void fetchReviewerAssignments()
        .then((data) => {
          if (!active) return;
          setAssignments(data);
          setAssignmentsError(false);

          return Promise.allSettled(
            data.map(async (assignment) => {
              const packet = await fetchReviewBlob(assignment.publication_id);
              return [assignment.publication_id, packet.title] as const;
            }),
          ).then((entries) => {
            if (!active) return;
            const map: Record<number, string> = {};
            for (const entry of entries) {
              if (entry.status === "fulfilled") {
                map[entry.value[0]] = entry.value[1];
              }
            }
            setTitles(map);
          });
        })
        .catch(() => {
          if (!active) return;
          setAssignments([]);
          setAssignmentsError(true);
        });
    }

    return () => {
      active = false;
    };
  }, [isOwner, isTeacher]);

  const eligibleReviewers = candidates.filter(
    (candidate) => candidate.academic_rank && candidate.specialization,
  );
  const conflictReviewerIds = new Set(
    (conflicts ?? []).map((conflict) => conflict.reviewer_id),
  );
  const assignableReviewers = eligibleReviewers.filter(
    (candidate) => !conflictReviewerIds.has(candidate.id),
  );

  function openCredentials(candidate: ReviewerCandidate) {
    setCredentialTarget(candidate);
    setCredentialRank(candidate.academic_rank ?? "");
    setCredentialSpecialization(candidate.specialization ?? "");
    setCredentialError(null);
  }

  async function saveCredentials() {
    if (!credentialTarget || credentialBusy) return;
    const rank = credentialRank.trim();
    const specialization = credentialSpecialization.trim();
    if (!rank || !specialization) {
      setCredentialError("الدرجة العلمية والتخصص مطلوبان.");
      return;
    }

    setCredentialBusy(true);
    setCredentialError(null);
    try {
      const outcome = await saveReviewerCredentials({
        userId: credentialTarget.id,
        academicRank: rank,
        specialization,
      });
      if (!outcome.ok) {
        setCredentialError(outcome.error);
        return;
      }
      setCredentialTarget(null);
      setReviewerNotice({
        kind: "success",
        text: `تم حفظ مؤهلات ${credentialTarget.name}.`,
      });
      await loadOwner();
    } finally {
      setCredentialBusy(false);
    }
  }

  async function removeCredentials(candidate: ReviewerCandidate) {
    setReviewerNotice(null);
    const outcome = await clearReviewerCredentials(candidate.id);
    if (!outcome.ok) {
      setReviewerNotice({ kind: "error", text: outcome.error });
      return;
    }
    setReviewerNotice({
      kind: "success",
      text: `تم حذف مؤهلات ${candidate.name}.`,
    });
    await loadOwner();
  }

  async function openAssign(item: ReviewQueueItem) {
    setAssignTarget(item);
    setReviewer1("");
    setReviewer2("");
    setAnonFile(item.anonymized_file ?? "");
    setDeadlineDays("30");
    setAssignError(null);
    setConflicts(null);
    void fetchPublicationConflicts(item.id)
      .then((rows) => setConflicts(rows))
      .catch(() => setConflicts([]));
  }

  async function saveAnonymizedFile() {
    if (!assignTarget || assignBusy) return;
    if (!anonFile.trim()) {
      setAssignError("اسم ملف التحكيم المجهول مطلوب.");
      return;
    }

    setAssignBusy(true);
    setAssignError(null);
    try {
      const outcome = await setAnonymizedFile(assignTarget.id, anonFile.trim());
      if (!outcome.ok) {
        setAssignError(outcome.error);
        return;
      }
      setAssignTarget({ ...assignTarget, anonymized_file: anonFile.trim() });
      setQueueNotice({
        kind: "success",
        text: "تم حفظ ملف التحكيم المجهول.",
      });
    } finally {
      setAssignBusy(false);
    }
  }

  async function submitAssignment() {
    if (!assignTarget || assignBusy) return;
    if (!reviewer1 || !reviewer2) {
      setAssignError("اختر محكّمين اثنين.");
      return;
    }
    if (reviewer1 === reviewer2) {
      setAssignError("يجب اختيار محكّمين مختلفين.");
      return;
    }
    const days = Number(deadlineDays);
    if (!Number.isInteger(days) || days < 1 || days > 180) {
      setAssignError("مهلة التحكيم يجب أن تكون بين 1 و180 يومًا.");
      return;
    }

    setAssignBusy(true);
    setAssignError(null);
    try {
      const outcome = await assignReviewers(
        assignTarget.id,
        Number(reviewer1),
        Number(reviewer2),
        days,
      );
      if (!outcome.ok) {
        setAssignError(outcome.error);
        return;
      }
      setQueueNotice({
        kind: "success",
        text: `تم إسناد «${assignTarget.title}» إلى محكّمين.`,
      });
      setAssignTarget(null);
      await loadOwner();
    } finally {
      setAssignBusy(false);
    }
  }

  function openExtend(item: ReviewQueueItem) {
    setExtendTarget(item);
    setExtendDays("7");
    setExtendError(null);
  }

  async function saveExtend() {
    if (!extendTarget || extendBusy) return;
    const days = Number(extendDays);
    if (!Number.isInteger(days) || days < 1 || days > 90) {
      setExtendError("عدد الأيام يجب أن يكون بين 1 و90.");
      return;
    }

    setExtendBusy(true);
    setExtendError(null);
    try {
      const outcome = await extendReviewDeadline({
        publicationId: extendTarget.id,
        days,
      });
      if (!outcome.ok) {
        setExtendError(outcome.error);
        return;
      }
      setExtendTarget(null);
      setQueueNotice({
        kind: "success",
        text: `تم تمديد مهلة «${extendTarget.title}» ${formatCount(days)} يومًا.`,
      });
      await loadOwner();
    } finally {
      setExtendBusy(false);
    }
  }

  function openReassign(item: ReviewQueueItem) {
    setReassignTarget(item);
    setReassignSlot("1");
    setReassignReviewerId("");
    setReassignError(null);
  }

  async function saveReassign() {
    if (!reassignTarget || reassignBusy) return;
    if (!reassignReviewerId) {
      setReassignError("اختر المحكّم البديل.");
      return;
    }

    setReassignBusy(true);
    setReassignError(null);
    try {
      const outcome = await reassignReviewer({
        publicationId: reassignTarget.id,
        slot: reassignSlot === "1" ? 1 : 2,
        reviewerId: Number(reassignReviewerId),
      });
      if (!outcome.ok) {
        setReassignError(outcome.error);
        return;
      }
      setReassignTarget(null);
      setQueueNotice({
        kind: "success",
        text: `تم تحديث المحكّم في «${reassignTarget.title}».`,
      });
      await loadOwner();
    } finally {
      setReassignBusy(false);
    }
  }

  function openDecision(item: ReviewQueueItem) {
    setDecisionTarget(item);
    setDecisionStatus(item.status === "accepted" ? "published" : "accepted");
    setDecisionNote(item.decision_note ?? "");
    setDecisionError(null);
  }

  async function saveDecision() {
    if (!decisionTarget || decisionBusy) return;

    setDecisionBusy(true);
    setDecisionError(null);
    try {
      const outcome = await decidePublication({
        publicationId: decisionTarget.id,
        status: decisionStatus,
        note: decisionNote,
      });
      if (!outcome.ok) {
        setDecisionError(outcome.error);
        return;
      }
      setDecisionTarget(null);
      setQueueNotice({
        kind: "success",
        text:
          outcome.status === "published"
            ? `تم نشر «${decisionTarget.title}».`
            : `تم حفظ قرار «${decisionTarget.title}».`,
      });
      await loadOwner();
    } finally {
      setDecisionBusy(false);
    }
  }

  function openBiblio(item: ReviewQueueItem) {
    setBiblioTarget(item);
    setBiblioDoi(item.doi ?? "");
    setBiblioVolume(item.volume ?? "");
    setBiblioIssue(item.issue ?? "");
    setBiblioPages(item.pages ?? "");
    setBiblioError(null);
  }

  async function saveBiblio() {
    if (!biblioTarget || biblioBusy) return;

    setBiblioBusy(true);
    setBiblioError(null);
    try {
      const outcome = await setPublicationBibliographic({
        publicationId: biblioTarget.id,
        doi: biblioDoi,
        volume: biblioVolume,
        issue: biblioIssue,
        pages: biblioPages,
      });
      if (!outcome.ok) {
        setBiblioError(outcome.error);
        return;
      }
      setBiblioTarget(null);
      setQueueNotice({
        kind: "success",
        text: `تم حفظ بيانات النشر لـ«${biblioTarget.title}».`,
      });
      await loadOwner();
    } finally {
      setBiblioBusy(false);
    }
  }

  function openTimeline(id: number, title: string) {
    setTimelineTarget({ id, title });
    setTimeline(null);
    setTimelineError(null);
    void fetchPublicationTimeline(id)
      .then((events) => setTimeline(events))
      .catch((error) =>
        setTimelineError(
          error instanceof Error
            ? error.message
            : "تعذّر تحميل السجل الزمني.",
        ),
      );
  }

  async function viewManuscript(path: string | null) {
    if (!path) return;
    const url = await createPublicationFileUrl(path);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setQueueNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
  }

  function openConflict(assignment: ReviewerAssignment) {
    setConflictTarget(assignment);
    setConflictReason("");
    setConflictError(null);
  }

  async function saveConflict() {
    if (!conflictTarget || conflictBusy) return;
    const reason = conflictReason.trim();
    if (!reason) {
      setConflictError("سبب تعارض المصالح مطلوب.");
      return;
    }

    setConflictBusy(true);
    setConflictError(null);
    try {
      const outcome = await declarePublicationConflict({
        publicationId: conflictTarget.publication_id,
        reason,
      });
      if (!outcome.ok) {
        setConflictError(outcome.error);
        return;
      }
      setConflictTarget(null);
      setReviewNotice({
        kind: "success",
        text: "تم تسجيل تعارض المصالح وإشعار إدارة النشر.",
      });
      await loadReviewer();
    } finally {
      setConflictBusy(false);
    }
  }

  async function openReview(assignment: ReviewerAssignment) {
    setReviewTarget(assignment);
    setBlob(null);
    setBlobError(null);
    setReviewError(null);
    setNotes("");
    setRecommendation("accept");
    setScores(
      Object.fromEntries(SCORE_AXES.map((axis) => [axis, "5"])) as Record<
        string,
        string
      >,
    );

    try {
      const packet = await fetchReviewBlob(assignment.publication_id);
      setBlob(packet);
    } catch (error) {
      setBlobError(
        error instanceof Error ? error.message : "تعذّر تحميل ملف التحكيم.",
      );
    }
  }

  async function submitReview() {
    if (!reviewTarget || !blob || reviewBusy) return;

    const parsed: Record<string, number> = {};
    for (const axis of SCORE_AXES) {
      const value = Number(scores[axis]);
      if (!Number.isFinite(value) || value < 0 || value > 10) {
        setReviewError("أدخل درجة من 0 إلى 10 لكل محور.");
        return;
      }
      parsed[axis] = value;
    }

    setReviewBusy(true);
    setReviewError(null);
    try {
      const outcome = await recordReviewDecision({
        publicationId: reviewTarget.publication_id,
        scores: parsed,
        recommendation,
        notes: notes.trim(),
      });

      if (!outcome.ok) {
        setReviewError(outcome.error);
        return;
      }

      setReviewNotice({
        kind: "success",
        text: outcome.final
          ? "اكتمل التحكيم وحُددت النتيجة النهائية."
          : "سُجّل قرارك بانتظار المحكّم الآخر.",
      });
      setReviewTarget(null);
      await loadReviewer();
    } finally {
      setReviewBusy(false);
    }
  }

  function openSubmit() {
    setSubmitTitle("");
    setSubmitAbstractAr("");
    setSubmitAbstractEn("");
    setSubmitKeywords("");
    setSubmitFile(null);
    setSubmitError(null);
    setSubmitOpen(true);
  }

  async function saveSubmission() {
    if (submitBusy) return;
    const title = submitTitle.trim();
    if (!title) {
      setSubmitError("عنوان البحث مطلوب.");
      return;
    }
    if (!submitFile) {
      setSubmitError("ملف البحث مطلوب.");
      return;
    }

    setSubmitBusy(true);
    setSubmitError(null);
    try {
      const outcome = await submitPublication({
        title,
        abstractAr: submitAbstractAr,
        abstractEn: submitAbstractEn,
        keywords: submitKeywords,
        file: submitFile,
      });
      if (!outcome.ok) {
        setSubmitError(outcome.error);
        return;
      }
      setSubmitOpen(false);
      setMyNotice({
        kind: "success",
        text: "تم تقديم البحث بنجاح. سيظهر في قائمة أبحاثك.",
      });
      await loadAuthor();
    } finally {
      setSubmitBusy(false);
    }
  }

  function openRevision(item: MyPublication) {
    setRevisionTarget(item);
    setRevisionNote("");
    setRevisionFile(null);
    setRevisionError(null);
  }

  async function saveRevision() {
    if (!revisionTarget || revisionBusy) return;
    if (!revisionFile) {
      setRevisionError("ملف النسخة المعدلة مطلوب.");
      return;
    }

    setRevisionBusy(true);
    setRevisionError(null);
    try {
      const outcome = await submitPublicationRevision({
        publicationId: revisionTarget.id,
        note: revisionNote,
        file: revisionFile,
      });
      if (!outcome.ok) {
        setRevisionError(outcome.error);
        return;
      }
      setRevisionTarget(null);
      setMyNotice({
        kind: "success",
        text: "تم إرسال النسخة المعدلة. سيعيد المحرر فحصها.",
      });
      await loadAuthor();
    } finally {
      setRevisionBusy(false);
    }
  }

  async function viewMyFile(path: string | null) {
    if (!path) return;
    const url = await createPublicationFileUrl(path);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setMyNotice({ kind: "error", text: "تعذّر تجهيز رابط الملف." });
  }

  if (!isOwner && !isTeacher) {
    return (
      <EmptyState
        icon={Scale}
        title="النشر العلمي"
        description="مسار النشر والتحكيم متاح للأساتذة والإدارة."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">النشر العلمي</h2>
          <p className="mt-1 text-xs text-az-muted">
            تقديم الأبحاث، إسناد التحكيم، وتسجيل قرارات المحكّمين.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/publications/catalog/"
            className={buttonClass({ variant: "outline" })}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            الكتالوج العام
          </Link>
          <Button
            variant="outline"
            onClick={() =>
              void (activeTab === "reviewer" ? loadReviewer() : loadOwner())
            }
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {isOwner ? (
          <button
            type="button"
            onClick={() => setTab("owner")}
            aria-pressed={activeTab === "owner"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "owner"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            إدارة التحكيم
          </button>
        ) : null}
        {isOwner ? (
          <button
            type="button"
            onClick={() => setTab("reviewers")}
            aria-pressed={activeTab === "reviewers"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "reviewers"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            المحكّمون
          </button>
        ) : null}
        {isTeacher ? (
          <button
            type="button"
            onClick={() => setTab("author")}
            aria-pressed={activeTab === "author"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "author"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            أبحاثي
          </button>
        ) : null}
        {isTeacher ? (
          <button
            type="button"
            onClick={() => setTab("reviewer")}
            aria-pressed={activeTab === "reviewer"}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              activeTab === "reviewer"
                ? "border-az-gold bg-az-gold/10 text-az-ink"
                : "border-az-line bg-az-surface text-az-muted",
            )}
          >
            مهام التحكيم
          </button>
        ) : null}
      </div>

      {activeTab === "owner" && isOwner ? (
        <div className="flex flex-wrap gap-2 rounded-az-sm border border-az-line bg-az-subtle p-2">
          {(
            [
              ["queue", FileSearch, "قائمة التحكيم"],
              ["reports", BarChart3, "التقارير"],
            ] as const
          ).map(([view, Icon, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => setOwnerView(view)}
              aria-pressed={ownerView === view}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold",
                ownerView === view
                  ? "border-az-navy bg-az-navy text-white"
                  : "border-az-line bg-az-surface text-az-muted",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {activeTab === "owner" && isOwner && ownerView === "reports" ? (
        <OwnerReports />
      ) : null}

      {activeTab === "author" && isTeacher ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>أبحاثي</CardTitle>
              <p className="mt-1 text-[11px] text-az-muted">
                قدّم بحثًا وتابع حالته وقرارات المحرر.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {myPublications ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(myPublications.length)}
                </Pill>
              ) : null}
              <Button size="sm" onClick={openSubmit}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                تقديم بحث
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {myNotice ? (
              <div
                role={myNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  myNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {myNotice.text}
              </div>
            ) : null}

            {myStatus === "loading" ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : myStatus === "error" ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل أبحاثك"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadAuthor()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : !myPublications || myPublications.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="لا توجد أبحاث مقدمة"
                description="قدّم بحثك الأول من زر «تقديم بحث»."
                action={
                  <Button size="sm" onClick={openSubmit}>
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    تقديم بحث
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {myPublications.map((item) => {
                  const meta = statusMeta(item.status);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start gap-3 px-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-az-ink">
                          {item.title || `بحث #${item.id}`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                          <Pill tone={meta.tone} size="sm">
                            {meta.label}
                          </Pill>
                          <span>
                            مقدّم: {formatAbsoluteTime(item.created_at)}
                          </span>
                          {item.published_at ? (
                            <span>
                              نُشر: {formatAbsoluteTime(item.published_at)}
                            </span>
                          ) : null}
                          {item.doi ? (
                            <a
                              href={`https://doi.org/${item.doi}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              dir="ltr"
                              className="font-semibold text-az-info hover:underline"
                            >
                              DOI: {item.doi}
                            </a>
                          ) : null}
                          {item.volume || item.issue || item.pages ? (
                            <span>
                              {item.volume ? `المجلد ${item.volume}` : ""}
                              {item.issue ? ` · العدد ${item.issue}` : ""}
                              {item.pages ? ` · ص ${item.pages}` : ""}
                            </span>
                          ) : null}
                          {item.revision_count > 0 ? (
                            <Pill tone="info" size="sm">
                              نسخ معدلة: {formatCount(item.revision_count)}
                            </Pill>
                          ) : null}
                          {item.last_revision_at ? (
                            <span>
                              آخر تعديل:{" "}
                              {formatAbsoluteTime(item.last_revision_at)}
                            </span>
                          ) : null}
                        </div>
                        {item.decision_note ? (
                          <p className="mt-1.5 rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5 text-[11px] leading-5 text-az-muted">
                            قرار المحرر: {item.decision_note}
                          </p>
                        ) : null}
                        {item.last_revision_note ? (
                          <p className="mt-1.5 text-[11px] leading-5 text-az-muted">
                            ملاحظتك على التعديل: {item.last_revision_note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5">
                        {item.status === "revisions" ? (
                          <Button
                            size="sm"
                            onClick={() => openRevision(item)}
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            تقديم نسخة معدلة
                          </Button>
                        ) : null}
                        {item.manuscript_file ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void viewMyFile(item.manuscript_file)
                            }
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            الملف
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            openTimeline(
                              item.id,
                              item.title || `بحث #${item.id}`,
                            )
                          }
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                          السجل
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "owner" && isOwner && ownerView === "queue" ? (
        <Card>
          <CardHeader>
            <CardTitle>قائمة التحكيم</CardTitle>
            {queue ? (
              <Pill tone="neutral" size="sm">
                {formatCount(queue.length)}
              </Pill>
            ) : null}
          </CardHeader>
          <CardContent>
            {queueNotice ? (
              <div
                role={queueNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  queueNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {queueNotice.text}
              </div>
            ) : null}

            {queue === null ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : queueError ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل قائمة التحكيم"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadOwner()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : queue.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="لا توجد أبحاث"
                description="ستظهر الأبحاث المقدمة هنا."
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {queue.map((item) => {
                  const meta = statusMeta(item.status);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3 px-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-az-ink">
                          {item.title || `بحث #${item.id}`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                          <Pill tone={meta.tone} size="sm">
                            {meta.label}
                          </Pill>
                          {item.author_name ? (
                            <span>المؤلف: {item.author_name}</span>
                          ) : null}
                          {item.round ? (
                            <span>الجولة {formatCount(item.round)}</span>
                          ) : (
                            <span>بلا جولة</span>
                          )}
                          {item.final_status ? (
                            <Pill tone="info" size="sm">
                              {FINAL_LABELS[item.final_status] ??
                                item.final_status}
                            </Pill>
                          ) : null}
                          {item.reviewer1_name || item.reviewer2_name ? (
                            <span>
                              المحكّمون:{" "}
                              {[item.reviewer1_name, item.reviewer2_name]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          ) : null}
                          <Pill
                            tone={item.anonymized_file ? "success" : "warning"}
                            size="sm"
                          >
                            {item.anonymized_file
                              ? "ملف مجهول معيّن"
                              : "ملف مجهول ناقص"}
                          </Pill>
                          {item.decision_deadline_at ? (
                            <span>
                              مهلة القرار:{" "}
                              {formatAbsoluteTime(item.decision_deadline_at)}
                            </span>
                          ) : null}
                          {item.published_at ? (
                            <span>
                              نُشر: {formatAbsoluteTime(item.published_at)}
                            </span>
                          ) : null}
                          {item.doi ? (
                            <a
                              href={`https://doi.org/${item.doi}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              dir="ltr"
                              className="font-semibold text-az-info hover:underline"
                            >
                              DOI: {item.doi}
                            </a>
                          ) : null}
                          {item.volume || item.issue || item.pages ? (
                            <span>
                              {item.volume ? `المجلد ${item.volume}` : ""}
                              {item.issue ? ` · العدد ${item.issue}` : ""}
                              {item.pages ? ` · ص ${item.pages}` : ""}
                            </span>
                          ) : null}
                          {item.revision_count > 0 ? (
                            <Pill tone="warning" size="sm">
                              نسخ معدلة: {formatCount(item.revision_count)}
                            </Pill>
                          ) : null}
                          {item.last_revision_at ? (
                            <span>
                              آخر تعديل:{" "}
                              {formatAbsoluteTime(item.last_revision_at)}
                            </span>
                          ) : null}
                        </div>
                        {item.decision_note ? (
                          <p className="mt-1.5 rounded-az-sm border border-az-line bg-az-subtle px-2 py-1.5 text-[11px] leading-5 text-az-muted">
                            قرار المحرر: {item.decision_note}
                          </p>
                        ) : null}
                        {item.last_revision_note ? (
                          <p className="mt-1.5 text-[11px] leading-5 text-az-muted">
                            ملاحظة المؤلف: {item.last_revision_note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        {item.manuscript_file ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              void viewManuscript(item.manuscript_file)
                            }
                            aria-label="عرض ملف البحث"
                            title="ملف البحث"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openDecision(item)}
                        >
                          <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                          قرار التحرير
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openAssign(item)}
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {item.round ? "جولة جديدة" : "إسناد محكّمين"}
                        </Button>
                        {item.status === "accepted" ||
                        item.status === "published" ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openBiblio(item)}
                            aria-label="بيانات النشر"
                            title="بيانات النشر"
                          >
                            <BookOpen
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Button>
                        ) : null}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            openTimeline(
                              item.id,
                              item.title || `بحث #${item.id}`,
                            )
                          }
                          aria-label="السجل الزمني"
                          title="السجل الزمني"
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        {item.round ? (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openExtend(item)}
                            >
                              <CalendarClock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              تمديد المهلة
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openReassign(item)}
                            >
                              <UserCog
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              إعادة إسناد
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "reviewers" && isOwner ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>مؤهلات المحكّمين</CardTitle>
              <p className="mt-1 text-[11px] text-az-muted">
                لا يمكن إسناد التحكيم إلا لأستاذ نشط له درجة علمية وتخصص
                معتمدان.
              </p>
            </div>
            <Pill tone="neutral" size="sm">
              {formatCount(candidates.length)}
            </Pill>
          </CardHeader>
          <CardContent>
            {reviewerNotice ? (
              <div
                role={reviewerNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  reviewerNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {reviewerNotice.text}
              </div>
            ) : null}

            {candidates.length === 0 ? (
              <EmptyState
                icon={Users}
                title="لا يوجد أساتذة نشطون"
                description="أضف أساتذة من بوابة المستخدمين أولًا."
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {candidates.map((candidate) => (
                  <li
                    key={candidate.id}
                    className="flex flex-wrap items-center gap-3 px-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-az-ink">
                        {candidate.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                        {candidate.position ? (
                          <span>{candidate.position}</span>
                        ) : null}
                        {candidate.has_credentials ? (
                          <>
                            <Pill tone="success" size="sm" dot>
                              مؤهل
                            </Pill>
                            <span>
                              {candidate.academic_rank} —{" "}
                              {candidate.specialization}
                            </span>
                            {candidate.verified_at ? (
                              <span>
                                اعتماد:{" "}
                                {formatAbsoluteTime(candidate.verified_at)}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <Pill tone="warning" size="sm" dot>
                            غير مؤهل
                          </Pill>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openCredentials(candidate)}
                      >
                        {candidate.has_credentials ? (
                          <BadgeCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldAlert
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {candidate.has_credentials
                          ? "تعديل المؤهلات"
                          : "تسجيل المؤهلات"}
                      </Button>
                      {candidate.has_credentials ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void removeCredentials(candidate)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          إزالة
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === "reviewer" && isTeacher ? (
        <Card>
          <CardHeader>
            <CardTitle>مهام التحكيم</CardTitle>
            {assignments ? (
              <Pill tone="neutral" size="sm">
                {formatCount(assignments.length)}
              </Pill>
            ) : null}
          </CardHeader>
          <CardContent>
            {reviewNotice ? (
              <div
                role={reviewNotice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "mb-3 rounded-az-sm border px-3 py-2 text-xs",
                  reviewNotice.kind === "error"
                    ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                    : "border-az-ok/20 bg-az-ok-bg text-az-ok",
                )}
              >
                {reviewNotice.text}
              </div>
            ) : null}

            {assignments === null ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : assignmentsError ? (
              <EmptyState
                icon={WifiOff}
                title="تعذّر تحميل مهام التحكيم"
                description="أعد المحاولة."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void loadReviewer()}
                  >
                    إعادة المحاولة
                  </Button>
                }
              />
            ) : assignments.length === 0 ? (
              <EmptyState
                icon={Scale}
                title="لا توجد مهام تحكيم"
                description="ستظهر هنا الأبحاث المسندة إليك."
              />
            ) : (
              <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                {assignments.map((assignment) => (
                  <li
                    key={`${assignment.publication_id}-${assignment.round}`}
                    className="flex flex-wrap items-center gap-3 px-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-az-ink">
                        {titles[assignment.publication_id] ||
                          `بحث #${assignment.publication_id}`}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                        <Pill tone="info" size="sm">
                          الجولة {formatCount(assignment.round)}
                        </Pill>
                        <Pill
                          tone={assignment.decided ? "success" : "warning"}
                          size="sm"
                          dot
                        >
                          {assignment.decided ? "تم القرار" : "بانتظار قرارك"}
                        </Pill>
                        {assignment.conflict_declared ? (
                          <Pill tone="danger" size="sm" dot>
                            تعارض مصالح
                          </Pill>
                        ) : null}
                        {assignment.decision_deadline_at ? (
                          <span>
                            المهلة:{" "}
                            {formatAbsoluteTime(
                              assignment.decision_deadline_at,
                            )}
                          </span>
                        ) : null}
                      </div>
                      {assignment.conflict_declared &&
                      assignment.conflict_reason ? (
                        <p className="mt-1.5 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-2 py-1.5 text-[11px] leading-5 text-az-danger">
                          تعارض معلن: {assignment.conflict_reason}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {!assignment.decided &&
                      !assignment.conflict_declared ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openConflict(assignment)}
                        >
                          <ShieldAlert
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          تعارض مصالح
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          assignment.decided || assignment.conflict_declared
                        }
                        onClick={() => void openReview(assignment)}
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        {assignment.conflict_declared
                          ? "موقوف"
                          : assignment.decided
                            ? "مكتمل"
                            : "مراجعة"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Owner: assign reviewers */}
      <Modal
        open={assignTarget !== null}
        onClose={() => {
          if (!assignBusy) setAssignTarget(null);
        }}
        title="إسناد محكّمين"
        description={assignTarget?.title}
        closeOnBackdrop={!assignBusy}
        closeOnEscape={!assignBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAssignTarget(null)}
              disabled={assignBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void submitAssignment()}
              disabled={assignBusy}
              aria-busy={assignBusy}
            >
              {assignBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Users className="h-4 w-4" aria-hidden="true" />
              )}
              إسناد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {assignError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {assignError}
            </p>
          ) : null}

          {conflicts && conflicts.length > 0 ? (
            <div className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-[11px] leading-6 text-az-danger">
              <p className="font-bold">تعارضات مصالح معلنة لهذا البحث:</p>
              <ul className="mt-1 list-inside list-disc">
                {conflicts.map((conflict) => (
                  <li key={conflict.reviewer_id}>
                    {conflict.reviewer_name}: {conflict.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {assignableReviewers.length < 2 ? (
            <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs text-az-warn">
              لا يوجد محكّمان مؤهلان متاحان (بمؤهلات مسجلة ودون تعارض مصالح).
              راجع مؤهلات المحكّمين أو التعارضات المعلنة.
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="publication-reviewer1" label="المحكّم الأول" required>
              <Select
                id="publication-reviewer1"
                value={reviewer1}
                onChange={(event) => setReviewer1(event.target.value)}
                disabled={assignBusy || conflicts === null}
              >
                <option value="">— اختر —</option>
                {assignableReviewers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} — {candidate.academic_rank}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="publication-reviewer2" label="المحكّم الثاني" required>
              <Select
                id="publication-reviewer2"
                value={reviewer2}
                onChange={(event) => setReviewer2(event.target.value)}
                disabled={assignBusy || conflicts === null}
              >
                <option value="">— اختر —</option>
                {assignableReviewers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} — {candidate.academic_rank}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            id="publication-deadline-days"
            label="مهلة التحكيم (أيام)"
            hint="الافتراضي 30 يومًا، والحد الأقصى 180 يومًا."
            required
          >
            <Input
              id="publication-deadline-days"
              type="number"
              min={1}
              max={180}
              value={deadlineDays}
              onChange={(event) => setDeadlineDays(event.target.value)}
              disabled={assignBusy}
            />
          </Field>

          <div className="rounded-az-sm border border-az-line bg-az-subtle p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-az-ink">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                تعارض المصالح المعلنة
              </p>
              {conflicts && conflicts.length > 0 ? (
                <Pill tone="warning" size="sm">
                  {formatCount(conflicts.length)}
                </Pill>
              ) : null}
            </div>

            {conflicts === null ? (
              <p className="mt-2 text-[11px] leading-5 text-az-muted">
                جارٍ تحميل التعارضات…
              </p>
            ) : conflicts.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {conflicts.map((conflict) => (
                  <li
                    key={conflict.reviewer_id}
                    className="rounded-az-sm border border-az-line bg-az-surface px-2 py-1.5"
                  >
                    <p className="text-[11px] font-semibold text-az-ink">
                      {conflict.reviewer_name}
                    </p>
                    <p className="text-[10px] text-az-muted">
                      {conflict.reason}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] leading-5 text-az-muted">
                لا توجد تعارضات معلنة لهذا البحث. يُعلن المحكّم تعارضه من مهام
                التحكيم، ويُستبعد تلقائيًا من الإسناد.
              </p>
            )}
          </div>

          <Field
            id="publication-anon-file"
            label="ملف التحكيم المجهول"
            hint="اسم الملف المخزّن مسبقًا في المنصة (مطلوب قبل الإسناد)."
          >
            <div className="flex gap-2">
              <Input
                id="publication-anon-file"
                dir="ltr"
                value={anonFile}
                onChange={(event) => setAnonFile(event.target.value)}
                placeholder="manuscript-anon.pdf"
                disabled={assignBusy}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => void saveAnonymizedFile()}
                disabled={assignBusy}
                className="shrink-0"
              >
                حفظ الملف
              </Button>
            </div>
          </Field>

          <p className="text-[11px] leading-5 text-az-muted">
            الإسناد يتطلب ملف تحكيم مجهولًا ومؤهلات تحكيم مسجلة للمحكّمين وفق
            قواعد المنصة.
          </p>
        </div>
      </Modal>

      {/* Owner: editorial decision */}
      <Modal
        open={decisionTarget !== null}
        onClose={() => {
          if (!decisionBusy) setDecisionTarget(null);
        }}
        title="قرار التحرير"
        description={decisionTarget?.title}
        closeOnBackdrop={!decisionBusy}
        closeOnEscape={!decisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDecisionTarget(null)}
              disabled={decisionBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveDecision()}
              disabled={decisionBusy}
              aria-busy={decisionBusy}
            >
              {decisionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Gavel className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ القرار
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {decisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {decisionError}
            </p>
          ) : null}

          {decisionTarget ? (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-az-muted">
              <Pill tone={statusMeta(decisionTarget.status).tone} size="sm">
                {statusMeta(decisionTarget.status).label}
              </Pill>
              {decisionTarget.author_name ? (
                <span>المؤلف: {decisionTarget.author_name}</span>
              ) : null}
              {decisionTarget.final_total_score !== null ? (
                <span>
                  معدل التحكيم: {formatCount(decisionTarget.final_total_score)}
                  /50
                </span>
              ) : null}
            </div>
          ) : null}

          <Field id="publication-decision-status" label="القرار" required>
            <Select
              id="publication-decision-status"
              value={decisionStatus}
              onChange={(event) =>
                setDecisionStatus(
                  event.target.value as PublicationDecisionStatus,
                )
              }
              disabled={decisionBusy}
            >
              <option value="accepted">قبول</option>
              <option value="revisions">طلب تعديلات</option>
              <option value="rejected">رفض</option>
              <option
                value="published"
                disabled={decisionTarget?.status !== "accepted"}
              >
                نشر
              </option>
            </Select>
          </Field>

          <Field
            id="publication-decision-note"
            label="ملاحظة القرار"
            hint="تظهر للمؤلف في لوحة «أبحاثي»."
          >
            <Textarea
              id="publication-decision-note"
              rows={4}
              value={decisionNote}
              onChange={(event) => setDecisionNote(event.target.value)}
              disabled={decisionBusy}
            />
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            لا يمكن النشر قبل القبول. عند النشر يُسجَّل تاريخ النشر ويظهر البحث
            للقرّاء في الكتالوج العام لاحقًا.
          </p>
        </div>
      </Modal>

      {/* Owner: reviewer credentials */}
      <Modal
        open={credentialTarget !== null}
        onClose={() => {
          if (!credentialBusy) setCredentialTarget(null);
        }}
        title="مؤهلات المحكّم"
        description={credentialTarget?.name}
        closeOnBackdrop={!credentialBusy}
        closeOnEscape={!credentialBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCredentialTarget(null)}
              disabled={credentialBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveCredentials()}
              disabled={credentialBusy}
              aria-busy={credentialBusy}
            >
              {credentialBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ المؤهلات
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {credentialError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {credentialError}
            </p>
          ) : null}

          <Field id="reviewer-rank" label="الدرجة العلمية" required>
            <Input
              id="reviewer-rank"
              value={credentialRank}
              onChange={(event) => setCredentialRank(event.target.value)}
              disabled={credentialBusy}
              placeholder="أستاذ / أستاذ مشارك / أستاذ مساعد…"
            />
          </Field>

          <Field id="reviewer-specialization" label="التخصص" required>
            <Input
              id="reviewer-specialization"
              value={credentialSpecialization}
              onChange={(event) =>
                setCredentialSpecialization(event.target.value)
              }
              disabled={credentialBusy}
              placeholder="القانون الخاص / القانون العام…"
            />
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            يُسجَّل الاعتماد باسم المالك وتاريخه تلقائيًا، ولا يستطيع الإسناد
            إلا لمن له مؤهلات معتمدة.
          </p>
        </div>
      </Modal>

      {/* Reviewer: conflict of interest */}
      <Modal
        open={conflictTarget !== null}
        onClose={() => {
          if (!conflictBusy) setConflictTarget(null);
        }}
        title="الإبلاغ عن تعارض مصالح"
        description={
          conflictTarget
            ? titles[conflictTarget.publication_id] ||
              `بحث #${conflictTarget.publication_id}`
            : undefined
        }
        closeOnBackdrop={!conflictBusy}
        closeOnEscape={!conflictBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConflictTarget(null)}
              disabled={conflictBusy}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => void saveConflict()}
              disabled={conflictBusy}
              aria-busy={conflictBusy}
            >
              {conflictBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              )}
              تسجيل التعارض
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {conflictError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {conflictError}
            </p>
          ) : null}

          <Field
            id="conflict-reason"
            label="سبب تعارض المصالح"
            required
            hint="مثال: صلة قرابة بالمؤلف، زمالة بحثية، منافسة أكاديمية."
          >
            <Textarea
              id="conflict-reason"
              rows={4}
              value={conflictReason}
              onChange={(event) => setConflictReason(event.target.value)}
              disabled={conflictBusy}
            />
          </Field>

          <p className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-[11px] leading-6 text-az-danger">
            بعد التسجيل يُشعر المالك، ويُمنع فتح ملف التحكيم أو تسجيل قرار
            لهذا البحث.
          </p>
        </div>
      </Modal>

      {/* Owner: bibliographic metadata */}
      <Modal
        open={biblioTarget !== null}
        onClose={() => {
          if (!biblioBusy) setBiblioTarget(null);
        }}
        title="بيانات النشر"
        description={biblioTarget?.title}
        closeOnBackdrop={!biblioBusy}
        closeOnEscape={!biblioBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setBiblioTarget(null)}
              disabled={biblioBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveBiblio()}
              disabled={biblioBusy}
              aria-busy={biblioBusy}
            >
              {biblioBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ البيانات
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {biblioError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {biblioError}
            </p>
          ) : null}

          <Field
            id="publication-doi"
            label="DOI"
            hint="مثال: 10.12345/alzain.2026.001 — يمكن لصق رابط doi.org كاملًا."
          >
            <Input
              id="publication-doi"
              dir="ltr"
              value={biblioDoi}
              onChange={(event) => setBiblioDoi(event.target.value)}
              disabled={biblioBusy}
              placeholder="10.12345/alzain.2026.001"
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="publication-volume" label="المجلد">
              <Input
                id="publication-volume"
                value={biblioVolume}
                onChange={(event) => setBiblioVolume(event.target.value)}
                disabled={biblioBusy}
              />
            </Field>
            <Field id="publication-issue" label="العدد">
              <Input
                id="publication-issue"
                value={biblioIssue}
                onChange={(event) => setBiblioIssue(event.target.value)}
                disabled={biblioBusy}
              />
            </Field>
            <Field id="publication-pages" label="الصفحات">
              <Input
                id="publication-pages"
                value={biblioPages}
                onChange={(event) => setBiblioPages(event.target.value)}
                disabled={biblioBusy}
                placeholder="45-67"
              />
            </Field>
          </div>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            تُستخدم هذه البيانات في الاقتباس الببليوغرافي بالكتالوج العام،
            ويُشعر المؤلف عند تحديثها.
          </p>
        </div>
      </Modal>

      {/* Publication timeline */}
      <Modal
        open={timelineTarget !== null}
        onClose={() => setTimelineTarget(null)}
        title="السجل الزمني"
        description={timelineTarget?.title}
        size="lg"
      >
        <div className="space-y-3">
          {timelineError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {timelineError}
            </p>
          ) : timeline === null ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : timeline.length === 0 ? (
            <EmptyState
              icon={History}
              title="لا توجد أحداث"
              description="ستظهر هنا مراحل البحث والقرارات."
            />
          ) : (
            <ol className="relative space-y-3 border-s border-az-line ps-4">
              {timeline.map((event) => {
                const meta = statusMeta(event.status);
                return (
                  <li key={event.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -start-[1.35rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-az-surface bg-az-gold"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-az-ink">
                        {event.label}
                      </p>
                      {event.status ? (
                        <Pill tone={meta.tone} size="sm">
                          {meta.label}
                        </Pill>
                      ) : null}
                    </div>
                    {event.note ? (
                      <p className="mt-1 text-[11px] leading-5 text-az-muted">
                        {event.note}
                      </p>
                    ) : null}
                    <p className="mt-1 text-[10px] text-az-muted">
                      {formatAbsoluteTime(event.created_at)}
                      {event.actor_name ? ` · ${event.actor_name}` : ""}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </Modal>

      {/* Reviewer: decision */}
      <Modal
        open={reviewTarget !== null}
        onClose={() => {
          if (!reviewBusy) setReviewTarget(null);
        }}
        title={blob?.title || "مراجعة البحث"}
        description={
          reviewTarget
            ? `الجولة ${formatCount(reviewTarget.round)} · تحكيم سري مزدوج`
            : undefined
        }
        size="lg"
        closeOnBackdrop={!reviewBusy}
        closeOnEscape={!reviewBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReviewTarget(null)}
              disabled={reviewBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void submitReview()}
              disabled={reviewBusy || !blob}
              aria-busy={reviewBusy}
            >
              {reviewBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ قرار التحكيم
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {reviewError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {reviewError}
            </p>
          ) : null}

          {blobError ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل الملف"
              description={blobError}
            />
          ) : blob === null ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <>
              {blob.abstract_ar ? (
                <div>
                  <h3 className="text-xs font-bold text-az-ink">
                    الملخص العربي
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-az-muted">
                    {blob.abstract_ar}
                  </p>
                </div>
              ) : null}
              {blob.abstract_en ? (
                <div>
                  <h3 className="text-xs font-bold text-az-ink">
                    Abstract (EN)
                  </h3>
                  <p
                    dir="ltr"
                    className="mt-1 whitespace-pre-wrap text-left text-xs leading-6 text-az-muted"
                  >
                    {blob.abstract_en}
                  </p>
                </div>
              ) : null}
              {blob.file ? (
                <p className="text-[11px] text-az-muted">
                  ملف التحكيم:{" "}
                  <span dir="ltr" className="font-semibold">
                    {blob.file}
                  </span>
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                {SCORE_AXES.map((axis) => (
                  <Field
                    key={axis}
                    id={`score-${axis}`}
                    label={AXIS_LABELS[axis] ?? axis}
                  >
                    <Input
                      id={`score-${axis}`}
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={scores[axis] ?? "5"}
                      onChange={(event) =>
                        setScores((current) => ({
                          ...current,
                          [axis]: event.target.value,
                        }))
                      }
                      disabled={reviewBusy}
                    />
                  </Field>
                ))}
              </div>

              <Field id="review-recommendation" label="التوصية" required>
                <Select
                  id="review-recommendation"
                  value={recommendation}
                  onChange={(event) => setRecommendation(event.target.value)}
                  disabled={reviewBusy}
                >
                  {RECOMMENDATIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="review-notes" label="ملاحظات المحكّم">
                <Textarea
                  id="review-notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  disabled={reviewBusy}
                  placeholder="ملاحظات سرية تظهر للمحرر"
                />
              </Field>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={submitOpen}
        onClose={() => {
          if (!submitBusy) setSubmitOpen(false);
        }}
        title="تقديم بحث"
        size="lg"
        closeOnBackdrop={!submitBusy}
        closeOnEscape={!submitBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setSubmitOpen(false)}
              disabled={submitBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveSubmission()}
              disabled={submitBusy}
              aria-busy={submitBusy}
            >
              {submitBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              تقديم البحث
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {submitError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {submitError}
            </p>
          ) : null}

          <Field id="submit-title" label="عنوان البحث" required>
            <Input
              id="submit-title"
              value={submitTitle}
              onChange={(event) => setSubmitTitle(event.target.value)}
              disabled={submitBusy}
              maxLength={250}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="submit-abstract-ar" label="الملخص العربي">
              <Textarea
                id="submit-abstract-ar"
                rows={4}
                value={submitAbstractAr}
                onChange={(event) => setSubmitAbstractAr(event.target.value)}
                disabled={submitBusy}
              />
            </Field>
            <Field id="submit-abstract-en" label="Abstract (EN)">
              <Textarea
                id="submit-abstract-en"
                rows={4}
                value={submitAbstractEn}
                onChange={(event) => setSubmitAbstractEn(event.target.value)}
                disabled={submitBusy}
                dir="ltr"
                className="text-left"
              />
            </Field>
          </div>

          <Field id="submit-keywords" label="الكلمات المفتاحية">
            <Input
              id="submit-keywords"
              value={submitKeywords}
              onChange={(event) => setSubmitKeywords(event.target.value)}
              disabled={submitBusy}
              placeholder="قانون، عقد، التزام…"
            />
          </Field>

          <Field
            id="submit-file"
            label="ملف البحث (PDF/DOCX حتى 25MB)"
            required
          >
            <Input
              id="submit-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) =>
                setSubmitFile(event.target.files?.[0] ?? null)
              }
              disabled={submitBusy}
            />
            {submitFile ? (
              <p className="mt-1 text-[10px] text-az-muted">
                {submitFile.name} · {Math.round(submitFile.size / 1024)} KB
              </p>
            ) : null}
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            بعد التقديم يظهر البحث في قائمة أبحاثك بحالة «مُقدَّم»، ثم يتولى المالك
            إسناد المحكّمين.
          </p>
        </div>
      </Modal>

      <Modal
        open={revisionTarget !== null}
        onClose={() => {
          if (!revisionBusy) setRevisionTarget(null);
        }}
        title="تقديم نسخة معدلة"
        description={revisionTarget?.title}
        closeOnBackdrop={!revisionBusy}
        closeOnEscape={!revisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRevisionTarget(null)}
              disabled={revisionBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveRevision()}
              disabled={revisionBusy}
              aria-busy={revisionBusy}
            >
              {revisionBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              إرسال النسخة المعدلة
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {revisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {revisionError}
            </p>
          ) : null}

          {revisionTarget?.decision_note ? (
            <div className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-[11px] leading-6 text-az-warn">
              <span className="font-bold">المطلوب من المحرر: </span>
              {revisionTarget.decision_note}
            </div>
          ) : null}

          <Field id="revision-note" label="ملاحظتك على التعديلات">
            <Textarea
              id="revision-note"
              rows={3}
              value={revisionNote}
              onChange={(event) => setRevisionNote(event.target.value)}
              disabled={revisionBusy}
              placeholder="اشرح ما تم تعديله باختصار…"
            />
          </Field>

          <Field
            id="revision-file"
            label="ملف النسخة المعدلة (PDF/DOCX حتى 25MB)"
            required
          >
            <Input
              id="revision-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) =>
                setRevisionFile(event.target.files?.[0] ?? null)
              }
              disabled={revisionBusy}
            />
            {revisionFile ? (
              <p className="mt-1 text-[10px] text-az-muted">
                {revisionFile.name} · {Math.round(revisionFile.size / 1024)} KB
              </p>
            ) : null}
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            بعد الإرسال يعود البحث إلى حالة «مُقدَّم» ليفحصه المحرر من جديد،
            وتُحفظ النسخة الجديدة في سجل النسخ.
          </p>
        </div>
      </Modal>

      <Modal
        open={extendTarget !== null}
        onClose={() => {
          if (!extendBusy) setExtendTarget(null);
        }}
        title="تمديد مهلة التحكيم"
        description={extendTarget?.title}
        closeOnBackdrop={!extendBusy}
        closeOnEscape={!extendBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setExtendTarget(null)}
              disabled={extendBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveExtend()}
              disabled={extendBusy}
              aria-busy={extendBusy}
            >
              {extendBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              )}
              تمديد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {extendError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {extendError}
            </p>
          ) : null}

          {extendTarget?.decision_deadline_at ? (
            <p className="text-[11px] text-az-muted">
              المهلة الحالية:{" "}
              {formatAbsoluteTime(extendTarget.decision_deadline_at)}
            </p>
          ) : null}

          <Field id="extend-days" label="عدد الأيام الإضافية" required>
            <Input
              id="extend-days"
              type="number"
              min={1}
              max={90}
              value={extendDays}
              onChange={(event) => setExtendDays(event.target.value)}
              disabled={extendBusy}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={reassignTarget !== null}
        onClose={() => {
          if (!reassignBusy) setReassignTarget(null);
        }}
        title="إعادة إسناد محكّم"
        description={reassignTarget?.title}
        closeOnBackdrop={!reassignBusy}
        closeOnEscape={!reassignBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReassignTarget(null)}
              disabled={reassignBusy}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveReassign()}
              disabled={reassignBusy}
              aria-busy={reassignBusy}
            >
              {reassignBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCog className="h-4 w-4" aria-hidden="true" />
              )}
              إعادة الإسناد
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {reassignError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
            >
              {reassignError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-1.5 text-[11px] text-az-muted">
            {reassignTarget?.reviewer1_name ? (
              <span>الأول: {reassignTarget.reviewer1_name}</span>
            ) : null}
            {reassignTarget?.reviewer2_name ? (
              <span>الثاني: {reassignTarget.reviewer2_name}</span>
            ) : null}
          </div>

          <Field id="reassign-slot" label="الموقع" required>
            <Select
              id="reassign-slot"
              value={reassignSlot}
              onChange={(event) =>
                setReassignSlot(event.target.value === "2" ? "2" : "1")
              }
              disabled={reassignBusy}
            >
              <option value="1">المحكّم الأول</option>
              <option value="2">المحكّم الثاني</option>
            </Select>
          </Field>

          <Field id="reassign-reviewer" label="المحكّم البديل" required>
            <Select
              id="reassign-reviewer"
              value={reassignReviewerId}
              onChange={(event) =>
                setReassignReviewerId(event.target.value)
              }
              disabled={reassignBusy}
            >
              <option value="">— اختر —</option>
              {eligibleReviewers.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} — {candidate.academic_rank}
                </option>
              ))}
            </Select>
          </Field>

          <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
            لا يمكن إعادة الإسناد إذا سجّل المحكّم الحالي قراره أو اكتمل
            التحكيم. يُرسل إشعار للمحكّم الجديد تلقائيًا.
          </p>
        </div>
      </Modal>
    </div>
  );
}
