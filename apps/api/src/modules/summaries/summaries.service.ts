import {
  MAX_SUMMARY_MONTHS,
  SUMMARY_MEASURES,
  SUMMARY_TIME_GROUPINGS,
  type Summary,
  type SummaryFilters,
  type SummaryGrouping,
  type SummaryMeasure,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { everyPage, pageOfList } from "../../lib/db";
import { httpErrors } from "../../lib/errors";
import type { ListQuery } from "../../lib/resource";
import { todayIn } from "../../lib/time";
import * as venuesService from "../venues/venues.service";
import { type Keys, MEASURES, type Part, type Values } from "./summary-measures";
import { addMonths, groupsBetween, periodOf, type TimeUnit } from "./summary-periods";

/** The reply field each grouping fills; a key no grouping names, such as currency, always splits rows. */
const GROUPING_FIELDS: Partial<Record<SummaryGrouping, string>> = {
  kind: "kind",
  status: "status",
  resource: "resourceId",
  plan: "planId",
  staff: "userId",
  channel: "channel",
};
const GROUPED_FIELDS = new Set(Object.values(GROUPING_FIELDS));
const MEASURE_ORDER = Object.keys(SUMMARY_MEASURES);

const isTimeUnit = (grouping: SummaryGrouping): grouping is TimeUnit =>
  (SUMMARY_TIME_GROUPINGS as readonly string[]).includes(grouping);

function check({ measures, groupBy = [], from, to }: SummaryFilters) {
  const problems: { field: string; message: string }[] = [];
  if (to < from) problems.push({ field: "to", message: "Must be on or after from" });
  else if (to >= addMonths(from, MAX_SUMMARY_MONTHS))
    problems.push({
      field: "to",
      message: `Must be less than ${MAX_SUMMARY_MONTHS} months after from`,
    });
  if (groupBy.filter(isTimeUnit).length > 1)
    problems.push({ field: "groupBy", message: "Pick at most one of day, week and month" });
  for (const grouping of groupBy) {
    if (isTimeUnit(grouping) || grouping === "venue") continue;
    const refusing = measures.filter(
      (measure) => !(SUMMARY_MEASURES[measure] as readonly string[]).includes(grouping),
    );
    if (refusing.length)
      problems.push({
        field: "groupBy",
        message: `${grouping} can't group ${refusing.join(", ")}`,
      });
  }
  if (problems.length) throw httpErrors.invalidRequest(problems);
}

/** The caller's venues, so staff limited to some venues only ever count those. */
async function venuesFor(auth: AuthContext, venueId: number | undefined) {
  if (venueId !== undefined) return [await venuesService.get(auth, venueId)];
  return everyPage((page) => venuesService.list(auth, { filters: {}, page }));
}

type Row = {
  measure: SummaryMeasure;
  period?: string;
  venueId?: number;
  keys: Keys;
  values: Values;
};

function compareRows(a: Row, b: Row) {
  return (
    (a.period ?? "").localeCompare(b.period ?? "") ||
    MEASURE_ORDER.indexOf(a.measure) - MEASURE_ORDER.indexOf(b.measure) ||
    (a.venueId ?? 0) - (b.venueId ?? 0) ||
    JSON.stringify(a.keys).localeCompare(JSON.stringify(b.keys))
  );
}

/**
 * SUM-01 to SUM-05: the asked-for measures over the period, worked out now, one row per measure
 * and group. Days are each venue's own; rows with nothing to count are left out.
 */
export async function list(
  auth: AuthContext,
  { filters, page }: ListQuery<SummaryFilters, "period">,
) {
  check(filters);
  const { measures, from, to, venueId } = filters;
  const groupBy = new Set(filters.groupBy);
  const unit = [...groupBy].find(isTimeUnit);
  const groups = groupsBetween(from, to, unit);
  const now = new Date();
  const venues = await venuesFor(auth, venueId);

  const rows = new Map<string, Row>();
  const add = (measure: SummaryMeasure, venue: number, { date, keys = {}, values }: Part) => {
    const rowKeys = Object.fromEntries(
      Object.entries(keys).filter(
        ([field]) =>
          !GROUPED_FIELDS.has(field) ||
          [...groupBy].some((grouping) => GROUPING_FIELDS[grouping] === field),
      ),
    );
    const row: Row = {
      measure,
      period: unit && periodOf(date, unit),
      venueId: groupBy.has("venue") ? venue : undefined,
      keys: rowKeys,
      values: {},
    };
    const id = JSON.stringify([row.measure, row.period, row.venueId, row.keys]);
    const existing = rows.get(id) ?? rows.set(id, row).get(id)!;
    for (const [name, value] of Object.entries(values))
      existing.values[name] = (existing.values[name] ?? 0) + value;
  };

  await Promise.all(
    venues.flatMap((venue) =>
      measures.map(async (measure) => {
        const scope = { auth, venue, from, to, groups, now, groupBy };
        const parts = await MEASURES[measure].collect({
          ...scope,
          today: todayIn(venue.timeZone, now),
        });
        for (const part of parts) add(measure, venue.id, part);
      }),
    ),
  );

  const sorted = [...rows.values()]
    .filter((row) => Object.values(row.values).some((value) => value !== 0))
    .sort(compareRows);
  if (page.sort.direction === "desc") sorted.reverse();
  const summaries = sorted.map(
    ({ measure, period, venueId: venue, keys, values }) =>
      ({
        measure,
        period,
        venueId: venue,
        ...Object.fromEntries(Object.entries(keys).filter(([field]) => GROUPED_FIELDS.has(field))),
        ...MEASURES[measure].toRow(values, keys, groupBy),
      }) as Summary,
  );
  return pageOfList(page, summaries);
}
