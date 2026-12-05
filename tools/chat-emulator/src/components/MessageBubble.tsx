import { richText } from "../lib/richText";
import type { ChatMessage, Choice, Choices, Delivery } from "../types";
import {
  ClockIcon,
  DocumentIcon,
  DoubleTickIcon,
  FailedIcon,
  ListIcon,
  LockIcon,
  ReplyIcon,
} from "./Icons";

interface Props {
  msg: ChatMessage;
  /** The first of a run from the same side gets the little tail, as in WhatsApp. */
  first: boolean;
  onTap: (choices: Choices, choice: Choice) => void;
  onOpenList: (choices: Choices) => void;
}

const DELIVERY_LABEL: Record<Delivery, string> = {
  sending: "Sending",
  delivered: "Delivered",
  read: "Read",
  failed: "Not delivered",
};

function Ticks({ status }: { status: Delivery }) {
  if (status === "sending") return <ClockIcon className="ticks" />;
  if (status === "failed") return <FailedIcon className="ticks ticks--failed" />;
  return <DoubleTickIcon className={"ticks" + (status === "read" ? " ticks--read" : "")} />;
}

export function MessageBubble({ msg, first, onTap, onOpenList }: Props) {
  if (msg.role === "sys" || msg.role === "err") {
    return (
      <div className={"note note--" + msg.role} role="status">
        {msg.role === "sys" && <LockIcon className="note__icon" />}
        {msg.text}
      </div>
    );
  }

  const photo = msg.attachment?.previewUrl;
  const metaOnPhoto = photo && !msg.text;
  const metaParts = (
    <>
      <time>{msg.time}</time>
      {msg.status && (
        <span title={DELIVERY_LABEL[msg.status]}>
          <Ticks status={msg.status} />
        </span>
      )}
    </>
  );
  const meta = <span className={"meta" + (metaOnPhoto ? " meta--photo" : "")}>{metaParts}</span>;
  const metaSpace = (
    <span className="meta-space" aria-hidden="true">
      {metaParts}
    </span>
  );

  return (
    <div className={`msg msg--${msg.role}` + (first ? " msg--first" : "")}>
      <div className={"bubble" + (photo ? " bubble--photo" : "")}>
        <div className="bubble__body">
          {msg.attachment &&
            (photo ? (
              <img className="bubble__photo" src={photo} alt={msg.attachment.name} />
            ) : (
              <div className="bubble__file">
                <DocumentIcon className="bubble__file-icon" />
                <span>
                  <span className="bubble__file-name">{msg.attachment.name}</span>
                  <span className="bubble__file-kind">
                    {msg.attachment.name.split(".").pop()?.toUpperCase() ?? "FILE"}
                  </span>
                </span>
              </div>
            ))}
          {msg.text && (
            <p className="bubble__text">
              {richText(msg.text)}
              {!msg.footer && metaSpace}
            </p>
          )}
          {msg.footer && (
            <p className="bubble__footer">
              {msg.footer}
              {metaSpace}
            </p>
          )}
          {meta}
        </div>
        {msg.choices?.kind === "list" && (
          <button
            type="button"
            className="bubble__list"
            onClick={() => onOpenList(msg.choices as Choices)}
          >
            <ListIcon />
            {msg.choices.listButton ?? "View options"}
          </button>
        )}
      </div>
      {msg.choices?.kind === "button" && (
        <div className="buttons">
          {msg.choices.options.map((option) => (
            <button
              key={option.id}
              type="button"
              className="buttons__one"
              onClick={() => onTap(msg.choices as Choices, option)}
            >
              <ReplyIcon />
              {option.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
