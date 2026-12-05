import { pgTable, text, unique, uniqueIndex } from "drizzle-orm/pg-core";

import { idColumn, timestampColumns } from "../../lib/db/columns";
import { tenantIdColumn } from "../platform/platform.tables";

export const customers = pgTable(
  "customers",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    phone: text("phone").notNull(),
    name: text("name").notNull(),
    ...timestampColumns(),
  },
  (table) => [
    uniqueIndex("customers_tenant_phone_unique").on(table.tenantId, table.phone),
    unique("customers_tenant_id_unique").on(table.tenantId, table.id),
  ],
);

export type CustomerRow = typeof customers.$inferSelect;

/** D-64: History says these changed but keeps neither value. */
export const CUSTOMER_PERSONAL_FIELDS = ["name", "phone"] as const satisfies (keyof CustomerRow)[];
