import { Spinner } from "@heroui/react";
import { FileText, ImageUp, Plus, ReceiptText, Send, X } from "lucide-react";
import { type ChangeEvent, type DragEvent, useMemo, useState } from "react";

import m from "../../i18n/en/booking";
import { isPdf, problemWith, type ReceiptProblem } from "./receiptFile";

const ACCEPTED = "image/jpeg,image/png,application/pdf";

type Props = {
  sending: boolean;
  onSend: (file: File) => void;
  /** A good file was picked, so sending it is what's left. */
  onPicked: () => void;
};

/** PAY-02: pick or drop the receipt, see it, then send it. A wrong file is refused before upload. */
export function ReceiptPicker({ sending, onSend, onPicked }: Props) {
  const [file, setFile] = useState<File>();
  const [problem, setProblem] = useState<{ kind: ReceiptProblem; file: File }>();
  const [dragging, setDragging] = useState(false);

  const take = (picked: File | undefined) => {
    if (!picked) return;
    const kind = problemWith(picked);
    setProblem(kind && { kind, file: picked });
    setFile(kind ? undefined : picked);
    if (!kind) onPicked();
  };
  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    take(event.currentTarget.files?.[0]);
    event.currentTarget.value = "";
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    take(event.dataTransfer.files[0]);
  };

  if (file) {
    return (
      <div className="grid animate-tt-rise gap-4">
        <div className="grid overflow-hidden rounded-[1.5rem] bg-[var(--tt-panel)] shadow-[var(--tt-shadow-raised)] ring-1 ring-[var(--tt-line)]">
          <Preview file={file} />
          <div className="flex items-center gap-3 py-2.5 pr-2.5 pl-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--accent)_12%,var(--tt-panel))] text-accent">
              <ReceiptText size={20} aria-hidden />
            </span>
            <div className="grid min-w-0 flex-1">
              <span className="truncate font-semibold">{file.name}</span>
              <span className="text-xs text-muted tabular-nums">{m.receipt.size(file.size)}</span>
            </div>
            <button
              type="button"
              onClick={() => setFile(undefined)}
              disabled={sending}
              aria-label={m.receipt.remove}
              className="tt-t1 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-transform hover:rotate-90 hover:bg-[var(--tt-hover)] hover:text-foreground active:scale-95 disabled:opacity-50"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => !sending && onSend(file)}
          aria-busy={sending}
          className="tt-volt-button tt-volt-arrive w-full text-lg ring-1 ring-cobalt/10"
        >
          {m.receipt.send}
          {sending ? <Spinner color="current" size="sm" /> : <Send size={19} aria-hidden />}
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-dragging={dragging}
        className="group relative grid min-h-64 cursor-pointer place-content-center justify-items-center gap-3 rounded-[1.5rem] bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_oklab,var(--accent)_12%,var(--tt-panel)),var(--tt-panel)_70%)] px-6 py-8 text-center transition-[background-color,scale,box-shadow] duration-300 hover:shadow-[0_24px_48px_-24px_rgb(10_36_112/0.4)] active:scale-[0.99] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--focus)] data-[dragging=true]:scale-[1.02] data-[dragging=true]:shadow-[0_0_0_6px_color-mix(in_oklab,var(--tt-volt)_70%,transparent)]"
      >
        <svg aria-hidden className="tt-drop-edge">
          <rect
            x="1.5"
            y="1.5"
            rx="22"
            style={{ width: "calc(100% - 3px)", height: "calc(100% - 3px)" }}
          />
        </svg>
        <span className="relative mb-1 transition-transform duration-300 ease-[var(--tt-ease)] group-hover:-translate-y-1.5 group-data-[dragging=true]:-translate-y-3 group-data-[dragging=true]:scale-110">
          <span className="tt-receipt-sway grid size-20 place-items-center rounded-[1.4rem] bg-white text-cobalt shadow-[0_16px_30px_-12px_rgb(10_36_112/0.45)]">
            <ReceiptText size={38} strokeWidth={1.75} aria-hidden />
          </span>
          <span className="absolute -right-2 -bottom-2 grid size-8 place-items-center rounded-full bg-volt text-cobalt shadow-[0_6px_14px_-4px_rgb(10_36_112/0.5)] transition-transform duration-300 group-hover:rotate-90">
            <Plus size={18} strokeWidth={3} aria-hidden />
          </span>
        </span>
        <span className="tt-display text-4xl text-cobalt">
          {dragging ? m.receipt.drop : m.receipt.choose}
        </span>{" "}
        <span className="max-w-xs text-pretty text-muted">{m.receipt.chooseBody}</span>{" "}
        <span className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-cobalt px-5 text-sm font-bold text-white transition-[background-color,translate] duration-200 group-hover:-translate-y-0.5 group-hover:bg-accent">
          <ImageUp size={17} aria-hidden />
          {m.receipt.from}
        </span>{" "}
        <span className="text-xs font-medium text-muted">{m.receipt.rules}</span>
        <input type="file" accept={ACCEPTED} onChange={onPick} className="sr-only" />
      </label>
      {problem && (
        <p
          key={`${problem.file.name}-${problem.file.size}`}
          role="alert"
          className="tt-tone-bad tt-tone-text flex animate-tt-nudge items-start gap-2 rounded-2xl bg-[color-mix(in_oklab,var(--tt-tone)_10%,var(--tt-panel))] p-3.5 text-sm font-semibold"
        >
          <X size={16} strokeWidth={3} aria-hidden className="mt-0.5 shrink-0" />
          {problem.kind === "tooBig"
            ? m.receipt.tooBig(m.receipt.size(problem.file.size))
            : m.receipt.wrongType}
        </p>
      )}
    </div>
  );
}

/** A look at the picked file: the photo itself, or a PDF sheet. */
function Preview({ file }: { file: File }) {
  // jsdom and very old browsers can't make object URLs; the PDF-style sheet stands in.
  const url = useMemo(
    () =>
      isPdf(file) || typeof URL.createObjectURL !== "function"
        ? undefined
        : URL.createObjectURL(file),
    [file],
  );

  if (!url) {
    return (
      <span className="grid h-40 place-items-center bg-[color-mix(in_oklab,var(--accent)_8%,var(--tt-panel))] text-accent">
        <FileText size={52} strokeWidth={1.5} aria-hidden className="animate-tt-pop" />
      </span>
    );
  }
  return (
    <img
      src={url}
      alt={m.receipt.preview}
      // Released once drawn: releasing it on unmount broke the picture when React remounts in dev.
      onLoad={() => URL.revokeObjectURL(url)}
      onError={() => URL.revokeObjectURL(url)}
      className="h-72 w-full animate-tt-fade bg-[repeating-conic-gradient(var(--tt-field)_0_25%,var(--tt-panel)_0_50%)] bg-[length:20px_20px] object-contain sm:h-80"
    />
  );
}
