import { getSupabaseClient } from "@/lib/supabase";

export type OwnerLibrarySection = {
  id: number;
  name: string;
  icon: string | null;
  position: number;
};

export type OwnerLibraryItem = {
  id: number;
  section_id: number;
  section_name: string | null;
  title: string;
  researcher: string | null;
  journal: string | null;
  publish_year: number | null;
  doi: string | null;
  abstract: string | null;
  description: string | null;
  filename: string | null;
  original_name: string | null;
  mime: string | null;
  size: number | null;
  kind: string | null;
  created_at: string;
};

export type LibraryItemInput = {
  sectionId: number;
  title: string;
  researcher?: string;
  journal?: string;
  publishYear?: number | null;
  doi?: string;
  abstract?: string;
  description?: string;
  kind?: string;
  file?: File | null;
};

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function fileKind(file: File | null | undefined): string | null {
  if (!file) return null;
  const type = file.type.toLowerCase();
  if (type.includes("pdf")) return "pdf";
  if (type.includes("word") || type.includes("document")) return "doc";
  if (type.includes("presentation") || type.includes("powerpoint")) return "ppt";
  if (type.includes("image")) return "image";
  if (type.includes("text")) return "text";
  return "file";
}

function safeFileName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(-120);
}

async function uploadLibraryFile(
  file: File,
  folder: string,
): Promise<{ path: string; originalName: string; mime: string; size: number }> {
  const path = `${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}-${safeFileName(file.name) || "file"}`;

  const { error } = await getSupabaseClient()
    .storage.from("library")
    .upload(path, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) throw new Error("تعذّر رفع الملف إلى المكتبة.");

  return {
    path,
    originalName: file.name,
    mime: file.type || "application/octet-stream",
    size: file.size,
  };
}

export async function fetchOwnerLibrary(): Promise<{
  sections: OwnerLibrarySection[];
  items: OwnerLibraryItem[];
}> {
  const supabase = getSupabaseClient();

  const [sectionsResult, itemsResult] = await Promise.all([
    supabase
      .from("library_sections")
      .select("id, name, icon, position")
      .order("position"),
    supabase
      .from("library_items")
      .select(
        "id, section_id, title, researcher, journal, publish_year, doi, abstract, description, filename, original_name, mime, size, kind, created_at",
      )
      .order("created_at", { ascending: false }),
  ]);

  if (sectionsResult.error || itemsResult.error) {
    throw new Error("تعذّر تحميل بيانات المكتبة.");
  }

  const sections = (sectionsResult.data ?? []).map((section) => ({
    id: section.id,
    name: section.name,
    icon: section.icon,
    position: Number(section.position ?? 0),
  }));
  const sectionMap = new Map(sections.map((section) => [section.id, section]));

  return {
    sections,
    items: (itemsResult.data ?? []).map((item) => ({
      id: item.id,
      section_id: item.section_id,
      section_name: sectionMap.get(item.section_id)?.name ?? null,
      title: item.title,
      researcher: item.researcher,
      journal: item.journal,
      publish_year: numberOrNull(item.publish_year),
      doi: item.doi,
      abstract: item.abstract,
      description: item.description,
      filename: item.filename,
      original_name: item.original_name,
      mime: item.mime,
      size: numberOrNull(item.size),
      kind: item.kind,
      created_at: item.created_at,
    })),
  };
}

export async function createLibraryItem(
  input: LibraryItemInput,
  createdBy: number | null,
): Promise<void> {
  let uploaded: {
    path: string;
    originalName: string;
    mime: string;
    size: number;
  } | null = null;

  if (input.file) {
    uploaded = await uploadLibraryFile(input.file, "items");
  }

  const { error } = await getSupabaseClient().from("library_items").insert({
    section_id: input.sectionId,
    title: input.title,
    researcher: input.researcher?.trim() || null,
    journal: input.journal?.trim() || null,
    publish_year: input.publishYear ?? null,
    doi: input.doi?.trim() || null,
    abstract: input.abstract?.trim() || null,
    description: input.description?.trim() || null,
    kind: input.kind || fileKind(input.file) || null,
    filename: uploaded?.path ?? null,
    original_name: uploaded?.originalName ?? null,
    mime: uploaded?.mime ?? null,
    size: uploaded?.size ?? null,
    created_by: createdBy,
  });

  if (error) {
    if (uploaded) {
      await getSupabaseClient().storage.from("library").remove([uploaded.path]);
    }
    throw new Error("تعذّر حفظ مادة المكتبة.");
  }
}

export async function updateLibraryItem(
  item: OwnerLibraryItem,
  input: LibraryItemInput,
): Promise<void> {
  let uploaded: {
    path: string;
    originalName: string;
    mime: string;
    size: number;
  } | null = null;

  if (input.file) {
    uploaded = await uploadLibraryFile(input.file, "items");
  }

  const { error } = await getSupabaseClient()
    .from("library_items")
    .update({
      section_id: input.sectionId,
      title: input.title,
      researcher: input.researcher?.trim() || null,
      journal: input.journal?.trim() || null,
      publish_year: input.publishYear ?? null,
      doi: input.doi?.trim() || null,
      abstract: input.abstract?.trim() || null,
      description: input.description?.trim() || null,
      kind: input.kind || (uploaded ? fileKind(input.file) : item.kind) || null,
      ...(uploaded
        ? {
            filename: uploaded.path,
            original_name: uploaded.originalName,
            mime: uploaded.mime,
            size: uploaded.size,
          }
        : {}),
    })
    .eq("id", item.id);

  if (error) {
    if (uploaded) {
      await getSupabaseClient().storage.from("library").remove([uploaded.path]);
    }
    throw new Error("تعذّر تحديث مادة المكتبة.");
  }

  if (uploaded && item.filename) {
    await getSupabaseClient().storage.from("library").remove([item.filename]);
  }
}

export async function deleteLibraryItem(item: OwnerLibraryItem): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("library_items")
    .delete()
    .eq("id", item.id);

  if (error) throw new Error("تعذّر حذف مادة المكتبة.");

  if (item.filename) {
    await supabase.storage.from("library").remove([item.filename]);
  }
}

export async function createLibrarySection(input: {
  name: string;
  icon?: string;
  position: number;
}): Promise<void> {
  const { error } = await getSupabaseClient().from("library_sections").insert({
    name: input.name.trim(),
    icon: input.icon?.trim() || null,
    position: input.position,
  });

  if (error) throw new Error("تعذّر إضافة قسم المكتبة.");
}

export async function updateLibrarySection(
  id: number,
  input: { name: string; icon?: string; position: number },
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("library_sections")
    .update({
      name: input.name.trim(),
      icon: input.icon?.trim() || null,
      position: input.position,
    })
    .eq("id", id);

  if (error) throw new Error("تعذّر تحديث قسم المكتبة.");
}

export async function deleteLibrarySection(id: number): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("library_sections")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(
      "تعذّر حذف القسم. تأكد من عدم وجود مواد مرتبطة به أولًا.",
    );
  }
}

export async function createLibraryItemUrl(
  filename: string,
): Promise<string | null> {
  const { data, error } = await getSupabaseClient()
    .storage.from("library")
    .createSignedUrl(filename, 300);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
