// Draws bank-app Transfer Receipts dated today, so the receipt reader finds them recent.
import { chromium } from "playwright";

export interface Receipt {
  rupees: number;
  payer: string;
  bank: string;
  accountName: string;
  accountNumber: string;
}

const RECEIPT_WIDTH = 390;
const RECEIPT_HEIGHT = 600;
const SHARP = 2;
const REFERENCE_DIGITS = 10;

const reference = () =>
  "FT" +
  Array.from(crypto.getRandomValues(new Uint8Array(REFERENCE_DIGITS)), (n) => n % 10).join("");

function html(receipt: Receipt) {
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });
  const time = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  });
  const amount = receipt.rupees.toLocaleString("en-US", { minimumFractionDigits: 2 });
  const row = (label: string, value: string) =>
    `<div class="row"><span>${label}</span><b>${value}</b></div>`;
  return `<!doctype html><html><head><style>
    body { margin: 0; font-family: Inter, "Segoe UI", Roboto, sans-serif; background: #f2f4f7; }
    .top { background: linear-gradient(160deg, #0b3d91, #1565c0); color: #fff; padding: 28px 24px 70px; }
    .bank { font-size: 15px; font-weight: 600; opacity: .9; }
    .card { background: #fff; margin: -50px 16px 0; border-radius: 18px; padding: 24px 20px;
            box-shadow: 0 6px 24px rgba(0,0,0,.08); }
    .tick { width: 54px; height: 54px; border-radius: 50%; background: #16a34a; color: #fff;
            display: grid; place-items: center; font-size: 30px; margin: 0 auto 10px; }
    h1 { text-align: center; font-size: 18px; margin: 0 0 4px; color: #111827; }
    .amount { text-align: center; font-size: 30px; font-weight: 700; color: #111827; margin: 8px 0 18px; }
    .row { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0;
           border-top: 1px solid #eef0f3; font-size: 13px; color: #6b7280; }
    .row b { color: #111827; font-weight: 600; text-align: right; }
  </style></head><body>
    <div class="top"><div class="bank">${receipt.bank} · Mobile Banking</div></div>
    <div class="card">
      <div class="tick">✓</div>
      <h1>Fund transfer successful</h1>
      <div class="amount">LKR ${amount}</div>
      ${row("Date", `${date}, ${time}`)}
      ${row("From", `${receipt.payer} ••••4821`)}
      ${row("To", receipt.accountName)}
      ${row("Account", receipt.accountNumber)}
      ${row("Reference", reference())}
      ${row("Remarks", "Booking")}
    </div>
  </body></html>`;
}

/** Writes each receipt as a PNG and returns the paths, in order. */
export async function drawReceipts(receipts: { path: string; receipt: Receipt }[]) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: RECEIPT_WIDTH, height: RECEIPT_HEIGHT },
      deviceScaleFactor: SHARP,
    });
    for (const { path, receipt } of receipts) {
      await page.setContent(html(receipt));
      await page.screenshot({ path });
    }
  } finally {
    await browser.close();
  }
  return receipts.map(({ path }) => path);
}
