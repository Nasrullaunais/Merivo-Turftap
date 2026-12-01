import { useEffect, useRef, useState } from "react";

import { choicesOf, fetchInbox, sendMedia, sendMessage, sendTap } from "./api";
import { Composer } from "./components/Composer";
import { ContactInfo } from "./components/ContactInfo";
import { Header } from "./components/Header";
import { DownIcon } from "./components/Icons";
import { ListSheet } from "./components/ListSheet";
import { MessageBubble } from "./components/MessageBubble";
import { TypingIndicator } from "./components/TypingIndicator";
import { useLocalStorage } from "./lib/useLocalStorage";
import { nowStamp, uid } from "./lib/util";
import type { ChatMessage, Choice, Choices, Delivery, Settings } from "./types";

const POLL_INTERVAL_MS = 1500;
const TOAST_MS = 2400;
// How far above the bottom the reader may scroll before the jump-down button shows.
const NEAR_BOTTOM_PX = 160;
// The first answer after n8n starts can take half a minute.
const REPLY_WAIT_MS = 60_000;

// `bun run demo` opens ?business=…&phone=…&name=Riders: set up, and shown like a business chat.
const link = new URLSearchParams(location.search);
const linkedSettings: Settings | undefined =
  link.get("business") && link.get("phone")
    ? { businessNumberId: link.get("business")!, phone: link.get("phone")! }
    : undefined;
const contactName = link.get("name") ?? undefined;
if (contactName) document.title = `${contactName} · WhatsApp`;

const greeting = (): ChatMessage => ({
  id: uid(),
  role: "sys",
  text: "Tap the name above to pick the business number and your phone, then write to the Assistant as a customer would.",
  time: nowStamp(),
});

export default function App() {
  const [savedSettings, setSettings] = useLocalStorage<Settings>("settings", {
    businessNumberId: "",
    phone: "",
  });
  const [settings, setLinkedSettings] = useState(linkedSettings ?? savedSettings);
  const changeSettings = (next: Settings) => {
    setLinkedSettings(next);
    setSettings(next);
  };
  const firstMessages = () => (contactName ? [] : [greeting()]);
  const [messages, setMessages] = useState<ChatMessage[]>(firstMessages);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [openList, setOpenList] = useState<Choices>();
  const [toast, setToast] = useState("");
  const [toastShown, setToastShown] = useState(false);
  const [awayFromBottom, setAwayFromBottom] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const waitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live = settings.businessNumberId.trim() !== "" && settings.phone.trim() !== "";
  const name = contactName ?? "TurfTap Assistant";

  const push = (msg: Omit<ChatMessage, "id" | "time">) => {
    const id = uid();
    setMessages((prev) => [...prev, { ...msg, id, time: nowStamp() }]);
    return id;
  };

  const mark = (id: string, status: Delivery) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));

  const showToast = (text: string) => {
    setToast(text);
    setToastShown(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastShown(false), TOAST_MS);
  };
  const unsupported = (what: string) => showToast(`${what} aren't part of the emulator`);

  const scrollDown = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  useEffect(scrollDown, [messages, waiting]);

  // Pin to the visual viewport so the on-screen keyboard shrinks the layout instead of scrolling it.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => document.documentElement.style.setProperty("--app-h", vv.height + "px");
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, []);

  // The Assistant answers through pretend Meta, so its replies are read from there.
  useEffect(() => {
    if (!live) return;
    let stopped = false;
    let afterId: number | undefined;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const fresh = await fetchInbox(settings, afterId ?? 0);
        const last = fresh.at(-1);
        if (stopped || !last) return;
        const caughtUp = afterId !== undefined;
        afterId = last.id;
        // Replies from before this page opened stay hidden; a chat starts empty.
        if (!caughtUp) return;
        clearTimeout(waitTimer.current);
        setWaiting(false);
        setMessages((prev) => [
          ...prev.map((m) => (m.status === "delivered" ? { ...m, status: "read" as const } : m)),
          ...fresh.map((m) => ({
            id: uid(),
            role: "rx" as const,
            text: m.text,
            choices: choicesOf(m.messageId, m.interactive),
            footer: m.interactive?.footer?.text,
            time: new Date(m.sentAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
          })),
        ]);
      } catch {
        // n8n is down or the workflows aren't loaded yet; the next tick tries again.
      } finally {
        afterId ??= 0;
      }
    };
    void poll();
    const timer = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [live, settings]);

  /** Shows what the customer sent, delivers it like Meta, and waits for the answer. */
  async function deliver(
    shown: Pick<ChatMessage, "text" | "attachment">,
    delivery: () => Promise<{ ok: boolean; status: number }>,
  ) {
    const id = push({ role: "tx", ...shown, status: "sending" });
    try {
      const res = await delivery();
      mark(id, res.ok ? "delivered" : "failed");
      if (!res.ok) {
        push({ role: "err", text: `The Assistant refused the message (HTTP ${res.status}).` });
        return;
      }
      setWaiting(true);
      clearTimeout(waitTimer.current);
      waitTimer.current = setTimeout(() => {
        setWaiting(false);
        push({
          role: "sys",
          text: "No reply. A turned-off tenant or an unlinked number gets none; otherwise check the run in n8n.",
        });
      }, REPLY_WAIT_MS);
    } catch (err) {
      mark(id, "failed");
      push({
        role: "err",
        text: `Could not reach n8n: ${err instanceof Error ? err.message : String(err)}. Is it running, with bun run assistant:setup done?`,
      });
    }
  }

  function ready() {
    if (live) return true;
    push({ role: "err", text: "Set the business number and your phone in contact info first." });
    setInfoOpen(true);
    return false;
  }

  function send() {
    const text = draft.trim();
    if (!text || !ready()) return;
    setDraft("");
    void deliver({ text }, () => sendMessage(settings, text));
  }

  function attach(file: File) {
    if (!ready()) return;
    const caption = draft.trim();
    setDraft("");
    const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
    void deliver({ text: caption, attachment: { name: file.name, previewUrl } }, () =>
      sendMedia(settings, file, caption),
    );
  }

  // WhatsApp shows a tapped button or list row as the customer's own message.
  const tap = (choices: Choices, choice: Choice) => {
    setOpenList(undefined);
    if (ready()) void deliver({ text: choice.title }, () => sendTap(settings, choices, choice));
  };

  const clearChat = () => setMessages(firstMessages());
  const sideOf = (m?: ChatMessage) => (m?.role === "tx" || m?.role === "rx" ? m.role : undefined);
  const lastSide = sideOf(messages.at(-1));

  return (
    <div className="app">
      <Header
        name={name}
        live={live}
        typing={waiting}
        onOpenInfo={() => setInfoOpen(true)}
        onClearChat={clearChat}
        onUnsupported={unsupported}
      />
      <div className="chat">
        <main
          className="stream"
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setAwayFromBottom(el.scrollHeight - el.scrollTop - el.clientHeight > NEAR_BOTTOM_PX);
          }}
        >
          <div className="stream__inner">
            <span className="day">Today</span>
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                msg={m}
                first={sideOf(messages[i - 1]) !== m.role}
                onTap={tap}
                onOpenList={setOpenList}
              />
            ))}
            {waiting && <TypingIndicator first={lastSide !== "rx"} />}
          </div>
        </main>
        <button
          type="button"
          className={"jump" + (awayFromBottom ? " jump--shown" : "")}
          aria-label="Scroll to the latest message"
          tabIndex={awayFromBottom ? 0 : -1}
          onClick={scrollDown}
        >
          <DownIcon />
        </button>
        <div className={"toast" + (toastShown ? " toast--shown" : "")} role="status">
          {toast}
        </div>
      </div>
      <Composer
        value={draft}
        onChange={setDraft}
        onSend={send}
        onAttach={attach}
        onUnsupported={unsupported}
      />
      <ListSheet choices={openList} onPick={tap} onClose={() => setOpenList(undefined)} />
      <ContactInfo
        open={infoOpen}
        name={name}
        live={live}
        settings={settings}
        onChange={changeSettings}
        onClose={() => setInfoOpen(false)}
        onClearChat={clearChat}
      />
    </div>
  );
}
