// Fills the coming week with bookings through the API, so every rule applies as it would live.
import { drawReceipts, type Receipt } from "./receipts";
import { API_URL, OWNER_PHONE, TENANT_SLUG, venueTime } from "./settings";

const WORK_DIR = `${import.meta.dir}/.work`;
const EARLIEST_START_MINUTES = 30;
const RUPEES = 100;
const SHORT_BY_RUPEES = 1000;

type Money = { amount: number; currency: string };
type Booking = {
  id: number;
  amountDue: Money;
  bankAccount: { bankName: string; accountName: string; accountNumber: string } | null;
};

/** What happens to a booking after it is made. */
type Outcome =
  | "walk-in cash"
  | "walk-in pay later"
  | "paid" // receipt sent and accepted
  | "receipt waiting" // receipt sent, matches, waits for a check
  | "receipt short" // receipt for less than is due, waits for a check
  | "not paid yet";

type Plan = {
  day: number;
  time: string;
  resource: string;
  slots: number;
  customer: string;
  outcome: Outcome;
};

const PHONES: Record<string, string> = {
  "Sahan Wijesinghe": "+94771460001",
  "Colombo Strikers": "+94771460002",
  "Ishara Gunasekara": "+94771460003",
  "Lahiru Dissanayake": "+94771460004",
  "Chamari Rathnayake": "+94771460005",
  "Office Five-a-side": "+94771460006",
  "Morning Kickers": "+94771460007",
  "Ayesha Karunaratne": "+94771460008",
  "Dinuka Herath": "+94771460009",
  "Supun Madushanka": "+94771460010",
  "Kavindu Senanayake": "+94771460011",
  "Ravindu Jayasekara": "+94771460012",
  "Weekend Warriors": "+94771460013",
  "Royal Old Boys": "+94771460014",
  "Thilini Abeysekera": "+94771460015",
  "Nuwan Pradeep": "+94771460016",
};

const plan = (
  day: number,
  time: string,
  resource: string,
  customer: string,
  outcome: Outcome,
  slots = 1,
): Plan => ({ day, time, resource, slots, customer, outcome });

const CASH = "walk-in cash";
const LATER = "walk-in pay later";

// Tomorrow 8 pm stays free on both courts: the WhatsApp part of the demo books it.
// Times already past when the demo starts are skipped.
const PLANS: Plan[] = [
  plan(0, "07:00", "Court A", "Morning Kickers", CASH),
  plan(0, "09:30", "Court B", "Nuwan Pradeep", CASH),
  plan(0, "11:00", "Court A", "Royal Old Boys", "paid", 2),
  plan(0, "12:00", "Pool Table 1", "Thilini Abeysekera", CASH, 2),
  plan(0, "14:00", "Court B", "Office Five-a-side", LATER),
  plan(0, "16:00", "Court A", "Weekend Warriors", CASH),
  plan(0, "17:00", "Table Tennis 1", "Sahan Wijesinghe", CASH),
  plan(0, "17:00", "Court B", "Nuwan Pradeep", CASH),
  plan(0, "18:00", "Court A", "Colombo Strikers", CASH),
  plan(0, "19:00", "Court B", "Ishara Gunasekara", "paid"),
  plan(0, "19:30", "Pool Table 1", "Lahiru Dissanayake", "paid", 2),
  plan(0, "20:00", "Court A", "Chamari Rathnayake", "paid"),
  plan(0, "21:00", "Court B", "Office Five-a-side", LATER),
  plan(0, "22:00", "Court A", "Royal Old Boys", CASH),
  plan(1, "06:30", "Court A", "Morning Kickers", "paid"),
  plan(1, "10:00", "Court B", "Thilini Abeysekera", CASH),
  plan(1, "16:00", "Court A", "Weekend Warriors", CASH),
  plan(1, "17:00", "Court B", "Royal Old Boys", LATER),
  plan(1, "18:00", "Court B", "Ayesha Karunaratne", "paid"),
  plan(1, "19:00", "Court A", "Dinuka Herath", "receipt waiting"),
  plan(1, "20:00", "Pool Table 2", "Supun Madushanka", "not paid yet", 2),
  plan(1, "21:00", "Court B", "Kavindu Senanayake", "receipt short"),
  plan(1, "22:00", "Court A", "Colombo Strikers", CASH),
  plan(2, "07:00", "Court B", "Morning Kickers", CASH),
  plan(2, "18:00", "Court A", "Colombo Strikers", CASH),
  plan(2, "19:00", "Court A", "Ishara Gunasekara", "paid"),
  plan(2, "20:00", "Court B", "Ravindu Jayasekara", "receipt waiting"),
  plan(2, "21:00", "Court A", "Office Five-a-side", LATER),
  plan(3, "18:00", "Court A", "Nuwan Pradeep", CASH),
  plan(3, "19:00", "Court B", "Office Five-a-side", LATER),
  plan(3, "20:00", "Court A", "Ayesha Karunaratne", "paid"),
  plan(3, "21:00", "Court B", "Royal Old Boys", CASH),
  plan(4, "18:30", "Table Tennis 1", "Sahan Wijesinghe", CASH, 2),
  plan(4, "19:00", "Court A", "Colombo Strikers", CASH),
  plan(4, "20:00", "Court B", "Weekend Warriors", CASH),
  plan(5, "09:00", "Court A", "Weekend Warriors", "paid"),
  plan(5, "10:00", "Court B", "Morning Kickers", CASH),
  plan(5, "16:00", "Court A", "Royal Old Boys", CASH, 2),
  plan(5, "18:00", "Court B", "Thilini Abeysekera", CASH),
  plan(6, "09:00", "Court B", "Nuwan Pradeep", CASH),
  plan(6, "17:00", "Court A", "Chamari Rathnayake", "paid"),
  plan(6, "19:00", "Court B", "Colombo Strikers", CASH),
];

type Caller = { phone: string; tenantId?: number };

async function call<T>(
  method: string,
  path: string,
  who: Caller,
  body?: object | FormData,
): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer fake:${who.phone}` };
  // Staff choose the tenant by id, customers by its slug (docs/architecture/tenancy.md).
  if (who.tenantId === undefined) headers["X-Tenant-Slug"] = TENANT_SLUG;
  else headers["X-Tenant-Id"] = String(who.tenantId);
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const reply = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
  if (!reply.ok) throw new Error(`${method} ${path}: ${reply.status} ${await reply.text()}`);
  return ((await reply.json()) as { data: T }).data;
}

async function signInOwner(): Promise<Caller> {
  const me = await call<{ tenants: { id: number; slug: string }[] }>("GET", "/v1/me", {
    phone: OWNER_PHONE,
  });
  return { phone: OWNER_PHONE, tenantId: me.tenants.find((t) => t.slug === TENANT_SLUG)!.id };
}

async function resourceIds() {
  const { content } = await call<{ content: { id: number; name: string }[] }>(
    "GET",
    "/v1/resources?size=100",
    { phone: OWNER_PHONE },
  );
  return new Map(content.map((resource) => [resource.name, resource.id]));
}

async function sendReceipt(
  booking: Booking,
  phone: string,
  payer: string,
  rupees: number,
  n: number,
) {
  const account = booking.bankAccount!;
  const receipt: Receipt = { rupees, payer, bank: account.bankName, ...account };
  const [path] = await drawReceipts([{ path: `${WORK_DIR}/receipt-${n}.png`, receipt }]);
  const form = new FormData();
  form.append("purpose", "RECEIPT");
  form.append("file", Bun.file(path!, { type: "image/png" }), "receipt.png");
  const file = await call<{ id: number }>("POST", "/v1/files", { phone }, form);
  return call<{ id: number }>(
    "POST",
    "/v1/payments",
    { phone },
    {
      kind: "TRANSFER",
      bookingId: booking.id,
      fileId: file.id,
    },
  );
}

export async function populate() {
  const owner = await signInOwner();
  const ids = await resourceIds();
  const earliest = Date.now() + EARLIEST_START_MINUTES * 60_000;
  let made = 0;
  for (const [n, plan] of PLANS.entries()) {
    const startsAt = venueTime(plan.day, plan.time);
    if (startsAt.getTime() < earliest) continue;
    const name = plan.customer;
    const phone = PHONES[name]!;
    const slot = {
      resourceId: ids.get(plan.resource)!,
      startsAt: startsAt.toISOString(),
      slots: plan.slots,
    };

    if (plan.outcome === CASH || plan.outcome === LATER) {
      const payment = plan.outcome === CASH ? "CASH" : "PAY_LATER";
      await call("POST", "/v1/bookings", owner, {
        ...slot,
        walkIn: { customerName: name, customerPhone: phone, payment },
      });
      made++;
      continue;
    }

    await call("POST", "/v1/customers", { phone }, { phone, name }).catch(() => undefined);
    const booking = await call<Booking>("POST", "/v1/bookings", { phone }, slot);
    made++;
    if (plan.outcome === "not paid yet") continue;
    const due = booking.amountDue.amount / RUPEES;
    const rupees = plan.outcome === "receipt short" ? due - SHORT_BY_RUPEES : due;
    const payment = await sendReceipt(booking, phone, name, rupees, n);
    if (plan.outcome === "paid")
      await call("PATCH", `/v1/payments/${payment.id}`, owner, { status: "ACCEPTED" });
  }
  return made;
}
