export function TypingIndicator({ first }: { first: boolean }) {
  return (
    <div className={"msg msg--rx" + (first ? " msg--first" : "")}>
      <div className="bubble bubble--typing" aria-label="The Assistant is typing">
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
      </div>
    </div>
  );
}
