"use client";

import { Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type { OwnerLectureCourse } from "@/lib/owner/lectures";
import { getSupabaseClient } from "@/lib/supabase";

type LectureFormModalProps = {
  courses: OwnerLectureCourse[];
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function LectureFormModal({
  courses,
  onClose,
  onSaved,
}: LectureFormModalProps) {
  const formId = useId();
  const [courseId, setCourseId] = useState(
    courses[0] ? String(courses[0].id) : "",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [lectureType, setLectureType] = useState("direct");
  const [duration, setDuration] = useState("120");
  const [broadcastMode, setBroadcastMode] = useState("");
  const [broadcastMedia, setBroadcastMedia] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function fail(message: string) {
    setFormError(message);
    setBusy(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const trimmedTitle = title.trim();
    setFormError(null);

    if (!courseId) {
      fail("اختر المقرر.");
      return;
    }

    if (!trimmedTitle) {
      fail("عنوان المحاضرة مطلوب.");
      return;
    }

    const durationValue = Number(duration);
    if (!Number.isFinite(durationValue) || durationValue <= 0) {
      fail("المدة يجب أن تكون رقمًا أكبر من صفر.");
      return;
    }

    let scheduledIso: string | undefined;
    if (scheduledAt) {
      const date = new Date(scheduledAt);
      if (Number.isNaN(date.getTime())) {
        fail("الموعد غير صالح.");
        return;
      }
      scheduledIso = date.toISOString();
    }

    setBusy(true);

    try {
      const { data, error } = await getSupabaseClient().rpc(
        "management_add_lecture",
        {
          p_course_id: Number(courseId),
          p_title: trimmedTitle,
          p_description: description.trim(),
          p_lecture_type: lectureType,
          p_duration_min: durationValue,
          p_youtube_url: youtubeUrl.trim(),
          p_live_url: liveUrl.trim(),
          p_broadcast_mode: broadcastMode || undefined,
          p_broadcast_media: broadcastMedia || undefined,
          p_scheduled_at: scheduledIso,
        },
      );

      if (error) {
        fail("تعذّرت إضافة المحاضرة. حاول مرة أخرى.");
        return;
      }

      const result = data as { ok?: boolean; error?: string } | null;
      if (result?.ok !== true) {
        fail(String(result?.error || "تعذّرت إضافة المحاضرة."));
        return;
      }

      const course = courses.find((item) => String(item.id) === courseId);
      onSaved(
        course
          ? `تمت إضافة «${trimmedTitle}» إلى «${course.title}».`
          : `تمت إضافة «${trimmedTitle}».`,
      );
    } catch {
      fail("تعذّرت إضافة المحاضرة. حاول مرة أخرى.");
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title="إضافة محاضرة"
      description="اربط المحاضرة بمقرر، وحدّد نوعها وموعدها وبيانات البث."
      size="lg"
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            إضافة المحاضرة
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <p
            role="alert"
            className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            {formError}
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="lecture-form-course" label="المقرر" required>
            <Select
              id="lecture-form-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
            >
              {courses.length === 0 ? (
                <option value="">لا توجد مقررات</option>
              ) : null}
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} — {course.title}
                </option>
              ))}
            </Select>
          </Field>

          <Field id="lecture-form-type" label="النوع" required>
            <Select
              id="lecture-form-type"
              value={lectureType}
              onChange={(event) => setLectureType(event.target.value)}
            >
              <option value="direct">مباشر</option>
              <option value="online">أونلاين</option>
              <option value="recorded">مسجل</option>
            </Select>
          </Field>

          <Field
            id="lecture-form-title"
            label="العنوان"
            required
            className="sm:col-span-2"
          >
            <Input
              id="lecture-form-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              required
            />
          </Field>

          <Field
            id="lecture-form-description"
            label="الوصف"
            className="sm:col-span-2"
          >
            <Textarea
              id="lecture-form-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </Field>

          <Field id="lecture-form-duration" label="المدة (دقيقة)">
            <Input
              id="lecture-form-duration"
              type="number"
              min={1}
              max={600}
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
            />
          </Field>

          <Field id="lecture-form-scheduled" label="الموعد">
            <Input
              id="lecture-form-scheduled"
              type="datetime-local"
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
            />
          </Field>

          <Field id="lecture-form-mode" label="وضع البث">
            <Select
              id="lecture-form-mode"
              value={broadcastMode}
              onChange={(event) => setBroadcastMode(event.target.value)}
            >
              <option value="">— افتراضي —</option>
              <option value="internal">على المنصة</option>
              <option value="youtube">YouTube</option>
              <option value="meet">Google Meet</option>
            </Select>
          </Field>

          <Field id="lecture-form-media" label="وسائط البث">
            <Select
              id="lecture-form-media"
              value={broadcastMedia}
              onChange={(event) => setBroadcastMedia(event.target.value)}
            >
              <option value="">—</option>
              <option value="audio">صوت</option>
              <option value="video">صوت وصورة</option>
              <option value="both">صوت وصورة (كامل)</option>
            </Select>
          </Field>

          <Field id="lecture-form-youtube" label="رابط YouTube">
            <Input
              id="lecture-form-youtube"
              dir="ltr"
              value={youtubeUrl}
              onChange={(event) => setYoutubeUrl(event.target.value)}
              placeholder="https://youtube.com/..."
            />
          </Field>

          <Field id="lecture-form-live" label="رابط البث المباشر">
            <Input
              id="lecture-form-live"
              dir="ltr"
              value={liveUrl}
              onChange={(event) => setLiveUrl(event.target.value)}
              placeholder="https://..."
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
