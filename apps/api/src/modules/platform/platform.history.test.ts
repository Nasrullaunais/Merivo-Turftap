import { describe, expect, it } from "bun:test";

import { runWithRequestContext } from "../../lib/request-context";
import { createTenant, historyOf, linkWhatsAppNumber, uniquePhone } from "../../test/fixtures";
import * as staffService from "../staff/staff.service";
import * as tenantsService from "./tenants.service";
import * as whatsappNumbersService from "./whatsapp-numbers.service";

const ADMIN_SCRIPT = { actorType: "platform_admin", userId: null, venueId: null };

describe("HIS-01 Platform Admin changes are recorded", () => {
  it("tenantCreate_recordsTheTenantAndItsFirstOwnerWithTheScriptRun", async () => {
    const slug = `h-${crypto.randomUUID().slice(0, 8)}`;
    const tenant = await runWithRequestContext({ requestId: "script-1" }, () =>
      tenantsService.create({
        slug,
        name: "Kick Off",
        ownerPhone: uniquePhone(),
        ownerName: "Saman",
      }),
    );

    expect(await historyOf("tenant", tenant.id)).toMatchObject([
      {
        ...ADMIN_SCRIPT,
        tenantId: tenant.id,
        action: "tenant.created",
        requestId: "script-1",
        changes: { slug: [null, slug], name: [null, "Kick Off"] },
      },
    ]);
    const [owner] = (
      await staffService.list(
        { actor: "system", tenantId: tenant.id },
        {
          filters: {},
          page: { page: 0, size: 1, sort: { field: "createdAt", direction: "asc" } },
        },
      )
    ).content;
    expect(await historyOf("staff", owner!.id)).toMatchObject([
      {
        ...ADMIN_SCRIPT,
        action: "staff.created",
        changes: { phone: "changed", role: [null, "OWNER"] },
      },
    ]);
  });

  it("tenantOffAndOn_areRecordedOnlyWhenTheyChangeSomething", async () => {
    const tenant = await createTenant();
    await tenantsService.setActive(tenant.slug, false);
    await tenantsService.setActive(tenant.slug, false);
    await tenantsService.setActive(tenant.slug, true);

    expect(await historyOf("tenant", tenant.id)).toMatchObject([
      { ...ADMIN_SCRIPT, action: "tenant.turned-off", changes: { active: [true, false] } },
      { ...ADMIN_SCRIPT, action: "tenant.turned-on", changes: { active: [false, true] } },
    ]);
  });

  it("whatsAppLinkAndUnlink_areRecorded", async () => {
    const tenant = await createTenant();
    const number = await linkWhatsAppNumber(tenant);
    await whatsappNumbersService.unlink(tenant.slug);

    expect(await historyOf("whatsapp-number", number.id)).toMatchObject([
      {
        ...ADMIN_SCRIPT,
        tenantId: tenant.id,
        action: "whatsapp-number.linked",
        changes: { phone: [null, number.phone] },
      },
      {
        ...ADMIN_SCRIPT,
        action: "whatsapp-number.unlinked",
        changes: { phone: [number.phone, null] },
      },
    ]);
  });
});
