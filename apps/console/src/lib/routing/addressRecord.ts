import { notFound } from "@tanstack/react-router";
import { Id } from "@turftap/contract";
import { ApiError } from "@turftap/ui";

const NOT_FOUND = 404;

/** An id read from the address. Anything that isn't one, like `/venues/abc`, is a page not found. */
export function idParam(raw: string): number {
  const id = Id.safeParse(Number(raw));
  if (!id.success) throw notFound();
  return id.data;
}

/** A page's record, loaded before it opens: one the API can't find makes the page not found. */
export async function loadRecord<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch (error) {
    if (error instanceof ApiError && error.status === NOT_FOUND) throw notFound();
    throw error;
  }
}
