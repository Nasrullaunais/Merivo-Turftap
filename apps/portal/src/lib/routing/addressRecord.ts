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

/** The API says the record isn't there (or isn't this customer's): the page shows "not found". */
export const isMissing = (error: unknown) =>
  error instanceof ApiError && error.status === NOT_FOUND;

/** Any other failed load opens the error page, with Try again, instead of a skeleton for ever. */
export function throwIfFailed(...errors: unknown[]): void {
  const failed = errors.find((error) => error && !isMissing(error));
  if (failed) throw failed;
}
