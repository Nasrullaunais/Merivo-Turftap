# Riders demo

A ready-made demo of TurfTap for venue owners, as the business "Riders": a futsal arena, a pool and table tennis hall, and a gym, with a busy week of bookings.

```bash
bun run demo     # about a minute; Ctrl+C stops everything
```

Each run starts from scratch in its own database (`turftap_demo`), so your usual local data is left alone. It needs Docker running, `bun run assistant:setup` done once, and `GEMINI_API_KEY` in `.env`. Stop `bun run dev` and `bun run emulator` first: the demo uses the same ports.

What makes it different from `bun run dev`:

- Receipts are read by the real AI reader (Gemini), and files are kept in local storage.
- The week is filled through the API: walk-ins, paid online bookings, two receipts waiting for a check (one of them for too little), and one booking waiting for payment. The past six days are filled too.
- `tools/demo/receipts/` gets bank Transfer Receipts dated today, to send in the chat.
- The chat emulator opens looking like the customer's WhatsApp chat with Riders.

Start it 10 minutes before the meeting. Run it again for the next meeting: receipts carry today's date, and a receipt sent twice is flagged as "used before".

## The walkthrough

### 1. Booking on WhatsApp (5 minutes)

Open the WhatsApp link the demo prints (port 5175).

1. Type: **Hi! Is there a futsal court free tomorrow at 8pm?** The first answer can take up to 30 seconds; later ones take 5 to 15.
2. Tap a court, then type a name, for example **Ashan Perera**.
3. The Assistant shows the booking and the price. Tap **Yes**. It holds the court and sends the bank details.
4. Tap the paperclip and pick **Receipt LKR 3,500.png** from `tools/demo/receipts/`. It's the advance for a LKR 7,000 evening slot. Tap **Yes** when asked if it's the receipt.

Points to make:

- The customer never fills a form, and the Assistant knows the venue's real free times and prices.
- It also understands Sinhala and Tamil, typed in either script or in English letters. Try **හෙට රෑ 8ට court එකක් තියෙනවද?**
- A daytime weekday slot costs LKR 5,000, so its advance is LKR 2,500: send **Receipt LKR 2,500.png** for that one. **Receipt LKR 1,500.png** is for too little, to show the warning.

### 2. Managing bookings in the Staff Console (10 minutes)

Open the console (port 5174) and sign in as the Owner, **+94770000001**.

1. **Receipt checks.** The receipt just sent is in the list, with **Checks pass**: the AI read the amount, date, bank and reference. Open **Kavindu Senanayake**: it shows **Amount differs**, as the receipt is LKR 1,000 short. Open the new receipt and tap **Accept**.
2. **Calendar.** The accepted booking is now **Confirmed**. Show the day and week views, the counts at the top, and the colours for waiting for payment, waiting for a receipt check, and confirmed. Tap an empty time to book a walk-in in a few taps.
3. **Check-ins.** At Riders Fitness, search a gym member by name or phone: **Kasun** (active), **Nimali** (not paid), **Ruwan** (ended).
4. **Venues** and **Staff.** Opening hours, prices for busy hours, payment rules and bank accounts are all set here, not by us.

Sign out and sign in as **Front Desk**, **+94770000003**, to show that staff get only what their role needs: Front Desk has no Staff page.

### 3. The public page (5 minutes)

Open the public page (port 5173). It looks best at phone size, so use the browser's device toolbar (F12, then the phone icon).

1. The venues, with the sport filters at the top.
2. Open **Riders Arena**, pick a day, and see the free times with their prices.
3. Pick a time and sign in with any phone number. Book it, and see the bank details and the receipt upload.

## Good to know

- The sign-in screens say "Test sign-in". In the live system people sign in with a one-time code sent to their phone.
- When staff accept a receipt, the live system sends the customer a WhatsApp message. The demo doesn't send messages, so nothing arrives in the chat.
- Venue photos uploaded in the console show on the public page, but they're cleared by the next `bun run demo`.
- If something doesn't start, look in `tools/demo/logs/`.
