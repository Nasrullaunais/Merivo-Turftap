# TurfTap teaser video: script and storyboard

A portrait video of about 1 minute 45 seconds (3:4, 1080 × 1440) for venue owners, shown before the live demo. It should leave them knowing one thing: **customers book and pay on WhatsApp by themselves, and the owner just taps Accept.**

- Voice: AI voice-over (Gemini `gemini-3.8-flash-tts`, voice `Achird`), calm and understated, not cheerful, not salesy. The lines live in `voice/lines.ts`, split into parts: each part is spoken on its own and starts at its moment in the scene, so no word is ever cut. The pictures keep pace with the voice: waits are cut and slow stretches sped up, so no pause runs longer than about two seconds.
- Sound: sound effects only, never music.
- Captions: every voice line is also on screen, big and bold, because many people watch videos with the sound off.
- Screens: everything is shown at phone size, the console too, because owners will run their venue from their phone.
- Data: the "Riders" demo venue from `bun run demo`. Customers and phone numbers are made up.

Legend: **Recorded** = the real app, driven by a script. **Drawn** = animation made for the video.

---

## 1. The problem (0:00–0:13) · Drawn

A phone lock screen at 11:04 pm. Notifications pile in, each with a buzz:

- Kasun: "machan is the court free at 8?"
- Nimali: "sent the money, pls check 🙏"
- +94 77 418 2290: "📷 Photo"
- Ruwan: "can we change to 7 instead?"
- Dilan: "bro did u get my transfer??"

The unread count climbs to 23. The camera pulls back to a messy desk: a notebook with crossed-out times, a phone propped against a cup.

The notebook is written in a handwriting font (Caveat, `src/fonts/`), and two of its lines get crossed out as the voice says "notebook".

**Voice:** "It's eleven at night, and your phone is still buzzing. *Is the court free at eight? Did you get my money?* Bookings in one chat, receipts in another, and a notebook holding it all together."

**Sound:** phone buzzes, a short, glassy two-note chime for each message (like a phone notification, made from scratch), a low "thud" when the notebook lands.

## 2. Meet TurfTap (0:13–0:19) · Drawn

The five messages from scene 1 float onto the dark green brand background in a trembling pile. The logo's ball drops into them, seen up close: it bounces, a ring of light blows the messages out to the edges, and its trail becomes the tick. The camera pulls back as the name "turftap" slides in beside it. On "handled for you", each message flips over into a settled card with a tick ("Court A booked · 8 pm", "Payment accepted", "Receipt checked", "Moved to 7 pm", "Advance received").

**Voice:** "Meet TurfTap. Bookings and payments, handled for you, right inside WhatsApp."

**Sound:** a soft bounce, a whoosh as the messages are blown away, a chime as the ball lands, a tick as the messages flip.

## 3. Booking on WhatsApp (0:19–0:42) · Recorded

The WhatsApp-style chat fills the screen. The customer types "Hi! Is there a futsal court free tomorrow at 8pm?" "typing…" shows for a moment, then the Assistant lists the free courts with prices. The customer taps a court and gives their name. The Assistant repeats the booking and the price, they tap **Yes**, and the bank details arrive with the amount and the time limit.

Short captions pop beside the key moments: **Your real free times** · **Your real prices** · **Booked only after "Yes"**.

**Voice:** "Your customers message you, just like they always do. No app to download, no forms to fill. The TurfTap Assistant answers with your real free times and prices. They tap a court, say yes, and it's booked. Your bank details go out right away. And you didn't lift a finger."

**Sound:** key taps while typing, a "pop" for each message in, a soft click on each tap.

## 4. Any language (0:42–0:48) · Recorded

A quick cut: a new chat, a question in Sinhala ("හෙට රෑ 8ට court එකක් තියෙනවද?"), and the answer comes back in Sinhala.

**Voice:** "In English, Sinhala or Tamil. Any time, day or night."

The voice reads "Singhala" and "Thamil" with a note to say them the Sri Lankan way (SING-huh-luh, THUH-mil); the captions keep the usual spelling.

## 5. The receipt (0:48–1:06) · Recorded

Two phones, recorded at the same moment: the customer's chat and the owner's Staff Console. The phone where the action is fills the frame; the other floats small in the top-left corner, labelled **Your customer** or **You**, and they swap smoothly as the action moves.

- **Customer:** they attach the transfer receipt with the paperclip and tap **Yes** when asked if it's the receipt.
- **Owner:** the receipt slides into **Receipt checks** live, shows "AI still reading", then **Checks pass**. They open it: **Everything matches**, with what the AI read. They tap **Accept** and see **Accepted**.
- **Customer:** "Your booking is confirmed" arrives in the chat. (The demo doesn't send WhatsApp messages, so the capture script puts the real message wording into the chat emulator.)

**Voice:** "Then they send the transfer receipt, right in the chat. TurfTap's AI reads the amount, date, bank and reference, and checks it against the booking. All you do is tap Accept. Your customer hears back straight away."

**Sound:** a "pop" as the receipt slides in, a soft tick when the checks pass, a warm chime on Accept, a quiet whoosh on each swap.

## 6. Problems caught (1:06–1:10) · Recorded

Another receipt opens: **Amount differs**, short by LKR 1,000. A quick flash of a receipt marked as **used before**.

**Voice:** "Paid too little? Or sent an old receipt? You'll see it straight away."

**Sound:** a low, gentle "bonk" for the warning. It shouldn't sound alarming.

## 7. Your day on one screen (1:10–1:22) · Recorded

The Today page on a busy Saturday evening: the page's clock is set to 17:52 whenever it's recorded, and the receipts waiting for a check are dated a few minutes earlier. The camera scrolls through **Needs you**, **Now and next** and **This week**'s money taken, each arriving as the voice names it. Then the menu, the calendar with its red "now" line, and a walk-in for the slot starting in 8 minutes: tap the free time, a recent customer, **Paid in cash**, **Book**. The new booking appears on the calendar. Callout: **Walk-in booked in 4 taps**.

**Voice:** "Your whole day on one screen: what needs you, who's coming next, and what you've earned. Walk-ins take just a few taps."

**Sound:** soft clicks, numbers ticking up.

## 8. A booking page too (1:22–1:26) · Recorded

The Customer Portal: the Riders venue page, a day picked, free times with prices, one tapped.

**Voice:** "Plus your own booking page, for customers who'd rather tap a link. They pick a day and a time, and book."

## 9. Close (1:26–1:30) · Drawn

Three short lines appear one after another as they are spoken: **Fewer calls. No lost receipts. Every slot paid.** The words drift away, and their three ticks fly up and merge into the ball, which drops in and draws the logo. Then the phone number **070 212 9862** and "by Merivo".

**Voice:** "Fewer calls. No lost receipts. Every slot paid. TurfTap. Less time on the phone, more time running your venue."

**Sound:** a soft whoosh as the ticks fly up, a pop as they merge, the logo's bounce and chime, then silence.

---

Voice-over total: about 215 words, 80 seconds in the chosen voice.

## Making the video

Run from `tools/video`. Everything made lands in `out/`, which isn't committed.

```bash
bun sfx/make.ts                                    # sound effects
bun --env-file=../../.env voice/lines.ts           # voice parts; add "booking" or "booking.2" to redo one
# In one fresh `bun run demo` (from the repo root), record the screens:
bun capture/whatsapp-booking.ts
bun capture/sinhala.ts
bun --env-file=../../.env capture/receipt.ts       # before receipt-problems.ts
bun --env-file=../../.env capture/receipt-problems.ts
bun --env-file=../../.env capture/today.ts
bun capture/portal.ts
bunx remotion render src/index.ts Teaser out/teaser.mp4 --concurrency=10 --crf=16
```

Each take books real slots, so a second take of the same scene needs a fresh demo (or, for `today.ts`, another free slot: `WALK_IN_TIME=19:00`).
