"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchLibrary,
  setLibraryFavorite,
  type LibraryItem,
  type LibrarySection,
} from "./library";

export type LibraryStatus = "loading" | "ready" | "error";

export function useLibrary(userId: number | null) {
  const [status, setStatus] = useState<LibraryStatus>("loading");
  const [sections, setSections] = useState<LibrarySection[]>([]);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  useEffect(() => {
    let active = true;

    void fetchLibrary()
      .then((data) => {
        if (!active) return;
        setSections(data.sections);
        setItems(data.items);
        setFavoriteIds(data.favoriteIds);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchLibrary();
      setSections(data.sections);
      setItems(data.items);
      setFavoriteIds(data.favoriteIds);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  const toggleFavorite = useCallback(
    async (itemId: number) => {
      if (!userId) return;

      const currentlyFavorite = favoriteIds.includes(itemId);
      const next = !currentlyFavorite;

      setFavoriteIds((current) =>
        next
          ? [...current, itemId]
          : current.filter((id) => id !== itemId),
      );

      try {
        await setLibraryFavorite(userId, itemId, next);
      } catch (error) {
        setFavoriteIds((current) =>
          next
            ? current.filter((id) => id !== itemId)
            : [...current, itemId],
        );
        throw error;
      }
    },
    [favoriteIds, userId],
  );

  return {
    status,
    sections,
    items,
    favoriteIds,
    refresh,
    toggleFavorite,
  };
}
