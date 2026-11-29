import { HISTORY_SORT_FIELDS, HistoryEntry, HistoryFilters } from "@turftap/contract";

import { defineResource } from "../../lib/resource";
import * as historyListService from "./history-list.service";

export const historyResource = defineResource({
  name: "history",
  operations: ["list"],
  serviceChecksPermission: ["list"],
  schemas: { item: HistoryEntry, filters: HistoryFilters },
  sort: { fields: HISTORY_SORT_FIELDS, default: "createdAt,desc" },
  service: historyListService,
});
