import { getSupabaseClient } from "@/lib/supabase";

export type LibrarySection = {
  id: number;
  name: string;
  icon: string | null;
  position: number;
};

export type LibraryItem = {
  id: number;
  section_id: number;
  title: string;
  researcher: string | null;
  journal: string | null;
  publish_year: number | null;
  abstract: string | null;
  description: string | null;
  doi: string | null;
  filename: string | null;
  original_name: string | null;
  mime: string | null;
  size: number | null;
  kind: string | null;
  created_at: string;
};

export type LibraryData = {
  sections: LibrarySection[];
  items: LibraryItem[];
  favoriteIds: number[];
};

function numberValue(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function textOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

export async function fetchLibrary(): Promise<LibraryData> {
  const supabase = getSupabaseClient();

  const [sectionsResult, itemsResult, favoritesResult] = await Promise.all([
    supabase
      .from("library_sections")
      .select("id, name, icon, position")
      .order("position"),
    supabase
      .from("library_items")
      .select(
        "id, section_id, title, researcher, journal, publish_year, abstract, description, doi, filename, original_name, mime, size, kind, created_at",
      )
      .order("created_at", { ascending: false }),
    supabase.from("library_favorites").select("item_id"),
  ]);

  if (sectionsResult.error || itemsResult.error) {
    throw new Error("تعذّر تحميل المكتبة.");
  }

  const favoriteIds = favoritesResult.error
    ? []
    : (favoritesResult.data ?? []).map((row) => numberValue(row.item_id));

  return {
    sections: (sectionsResult.data ?? []).map((section) => ({
      id: section.id,
      name: section.name,
      icon: section.icon,
      position: numberValue(section.position),
    })),
    items: (itemsResult.data ?? []).map((item) => ({
      id: item.id,
      section_id: item.section_id,
      title: item.title,
      researcher: textOrNull(item.researcher),
      journal: textOrNull(item.journal),
      publish_year:
        item.publish_year === null ? null : numberValue(item.publish_year),
      abstract: textOrNull(item.abstract),
      description: textOrNull(item.description),
      doi: textOrNull(item.doi),
      filename: textOrNull(item.filename),
      original_name: textOrNull(item.original_name),
      mime: textOrNull(item.mime),
      size: item.size === null ? null : numberValue(item.size),
      kind: textOrNull(item.kind),
      created_at: item.created_at,
    })),
    favoriteIds,
  };
}

export async function setLibraryFavorite(
  userId: number,
  itemId: number,
  favorite: boolean,
): Promise<void> {
  const supabase = getSupabaseClient();

  if (favorite) {
    const { error } = await supabase
      .from("library_favorites")
      .upsert(
        { user_id: userId, item_id: itemId },
        { onConflict: "user_id,item_id" },
      );

    if (error) {
      throw new Error("تعذّر إضافة المادة إلى المفضلة.");
    }
    return;
  }

  const { error } = await supabase
    .from("library_favorites")
    .delete()
    .eq("user_id", userId)
    .eq("item_id", itemId);

  if (error) {
    throw new Error("تعذّر إزالة المادة من المفضلة.");
  }
}

export async function createLibraryFileUrl(
  filename: string,
): Promise<string | null> {
  const { data, error } = await getSupabaseClient()
    .storage.from("library")
    .createSignedUrl(filename, 300);

  if (error || !data?.signedUrl) {
    throw new Error("تعذّر تجهيز رابط الملف.");
  }

  return data.signedUrl;
}
