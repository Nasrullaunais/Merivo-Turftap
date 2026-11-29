import { MAX_PAGE_SIZE, type Page } from "@turftap/contract";
import { asc, desc, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export type PageRequest<Field extends string = string> = {
  page: number;
  size: number;
  sort: { field: Field; direction: "asc" | "desc" };
};

/**
 * The ORDER BY for a page. `id` breaks ties so rows never swap places between pages.
 * Sort text by `sql\`lower(column)\`` so "alpha" and "Bravo" sort the way people expect.
 */
export function sortBy<Field extends string>(
  request: PageRequest<Field>,
  columns: Record<Field, AnyPgColumn | SQL>,
  id: AnyPgColumn,
): SQL[] {
  const order = request.sort.direction === "asc" ? asc : desc;
  return [order(columns[request.sort.field]), order(id)];
}

export async function pageOf<T>(
  request: PageRequest,
  rows: Promise<T[]>,
  total: Promise<number>,
): Promise<Page<T>> {
  const [content, totalElements] = await Promise.all([rows, total]);
  return {
    content,
    page: request.page,
    size: request.size,
    totalElements,
    totalPages: Math.ceil(totalElements / request.size),
  };
}

/** One page of a list already worked out in memory, for computed resources. */
export function pageOfList<T>(request: PageRequest, rows: T[]): Page<T> {
  const first = request.page * request.size;
  return {
    content: rows.slice(first, first + request.size),
    page: request.page,
    size: request.size,
    totalElements: rows.length,
    totalPages: Math.ceil(rows.length / request.size),
  };
}

/** Every page of a list, oldest first, for computed resources that need all of it. */
export async function everyPage<T>(list: (page: PageRequest<"createdAt">) => Promise<Page<T>>) {
  const items: T[] = [];
  for (let page = 0; ; page++) {
    const result = await list({
      page,
      size: MAX_PAGE_SIZE,
      sort: { field: "createdAt", direction: "asc" },
    });
    items.push(...result.content);
    if (page + 1 >= result.totalPages) return items;
  }
}
