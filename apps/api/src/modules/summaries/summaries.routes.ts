import { SUMMARY_SORT_FIELDS, Summary, SummaryFilters } from "@turftap/contract";

import { defineResource } from "../../lib/resource";
import * as summariesService from "./summaries.service";

export const summariesResource = defineResource({
  name: "summaries",
  operations: ["list"],
  schemas: { item: Summary, filters: SummaryFilters },
  sort: { fields: SUMMARY_SORT_FIELDS, default: "period,asc" },
  service: summariesService,
});
