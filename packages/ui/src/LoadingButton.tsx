import { Button, type ButtonProps, Spinner } from "@heroui/react";
import type { LucideIcon } from "lucide-react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

type Work = {
  /**
   * The work. While the promise it returns is unsettled the button shows a spinner and ignores
   * presses. On a submit button it runs when the form submits, after the browser's field checks.
   */
  onPress?: () => unknown;
  /** Busy with work started some other way, such as a keyboard shortcut. */
  isPending?: boolean;
  icon?: LucideIcon;
  iconAt?: "start" | "end";
  children?: ReactNode;
};

const ICON_SIZE = { start: 16, end: 20, only: 17 };

/** One press, one action: later presses are ignored until the first one's work settles. */
function useOnePress({ onPress, isPending = false }: Work, isSubmit: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  const running = useRef(false);
  const [isRunning, setRunning] = useState(false);

  const run = () => {
    if (running.current || isPending) return;
    const work = onPress?.();
    if (!(work instanceof Promise)) return;
    running.current = true;
    setRunning(true);
    const stop = () => {
      running.current = false;
      setRunning(false);
    };
    // A failed request is already shown, by the query client's toast or by the page.
    work.then(stop, stop);
  };

  const submitted = useEffectEvent((event: SubmitEvent) => {
    if (event.submitter && event.submitter !== button.current) return;
    event.preventDefault();
    run();
  });
  useEffect(() => {
    const form = isSubmit ? button.current?.form : null;
    form?.addEventListener("submit", submitted);
    return () => form?.removeEventListener("submit", submitted);
  }, [isSubmit]);

  return { button, run, isBusy: isRunning || isPending };
}

type ContentProps = Work & { isBusy: boolean; isIconOnly?: boolean };

function Content({ icon: Icon, iconAt = "start", children, isBusy, isIconOnly }: ContentProps) {
  const spinner = <Spinner color="current" size="sm" />;
  const icon = (at: keyof typeof ICON_SIZE) =>
    Icon && (isBusy ? spinner : <Icon aria-hidden size={ICON_SIZE[at]} />);
  if (isIconOnly)
    return (
      <>
        {children}
        {icon("only")}
      </>
    );
  if (Icon)
    return (
      <>
        {iconAt === "start" && icon("start")}
        {children}
        {iconAt === "end" && icon("end")}
      </>
    );
  return (
    <span className="grid place-items-center">
      <span className={`col-start-1 row-start-1 tt-t1 ${isBusy ? "opacity-0" : ""}`}>
        {children}
      </span>
      {isBusy && <span className="col-start-1 row-start-1 flex animate-tt-pop">{spinner}</span>}
    </span>
  );
}

type Props = Omit<ButtonProps, "children" | "isPending" | "onPress"> & Work;

/** A button that starts work, in the console's button look. */
export function LoadingButton(allProps: Props) {
  const { onPress, isPending, icon, iconAt, children, className, ...props } = allProps;
  const isSubmit = props.type === "submit";
  const { button, run, isBusy } = useOnePress({ onPress, isPending }, isSubmit);
  return (
    <Button
      {...props}
      ref={button}
      // HeroUI drops pointer events while pending, so a double tap's second click lands behind it.
      className={`data-[pending=true]:pointer-events-auto ${className ?? ""}`}
      isPending={isBusy}
      onPress={isSubmit ? undefined : run}
    >
      <Content icon={icon} iconAt={iconAt} isBusy={isBusy} isIconOnly={props.isIconOnly}>
        {children}
      </Content>
    </Button>
  );
}

type PlainProps = Work & {
  type?: "button" | "submit";
  isDisabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
};

/** The same button with no look of its own, for screens that style their buttons themselves. */
export function PlainLoadingButton({ type = "button", isDisabled, ...props }: PlainProps) {
  const { onPress, isPending, icon, iconAt, children, ...rest } = props;
  const isSubmit = type === "submit";
  const { button, run, isBusy } = useOnePress({ onPress, isPending }, isSubmit);
  return (
    <button
      {...rest}
      ref={button}
      // While busy it stops being a submit button, so another press can't send the form again.
      type={isSubmit && !isBusy ? "submit" : "button"}
      disabled={isDisabled}
      aria-busy={isBusy}
      onClick={isSubmit ? undefined : run}
    >
      <Content icon={icon} iconAt={iconAt} isBusy={isBusy}>
        {children}
      </Content>
    </button>
  );
}
