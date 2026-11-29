import { db } from "../../lib/db";
import { historyEntries, type NewHistoryEntry } from "./history.tables";

export async function insert(tenantId: number, entry: Omit<NewHistoryEntry, "tenantId">) {
  await db()
    .insert(historyEntries)
    .values({ ...entry, tenantId });
}
