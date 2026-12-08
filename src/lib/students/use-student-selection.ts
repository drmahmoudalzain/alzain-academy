"use client";

import { useMemo, useState } from "react";

export function useStudentSelection<T extends { id: number }>(rows: T[]) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedIds.has(row.id)),
    [rows, selectedIds],
  );

  const allSelected =
    rows.length > 0 && rows.every((row) => selectedIds.has(row.id));

  function toggle(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds(allSelected ? new Set() : new Set(rows.map((row) => row.id)));
  }

  function clear() {
    setSelectedIds(new Set());
  }

  return {
    selectedIds,
    selectedRows,
    allSelected,
    selectedCount: selectedRows.length,
    toggle,
    toggleAll,
    clear,
  };
}
