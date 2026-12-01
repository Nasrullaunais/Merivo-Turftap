import { Button, FieldError, Form, Input, Label, Skeleton, TextField } from "@heroui/react";
import { BankAccountInput, CreateVenue, FULL_AMOUNT_PERCENT } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import {
  ArrowRight,
  CalendarX2,
  Check,
  CircleCheck,
  Copy,
  CopyPlus,
  CreditCard,
  Landmark,
  type LucideIcon,
  Pencil,
  Repeat,
  Store,
  Timer,
  Wallet,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Radio, RadioGroup } from "react-aria-components";

import { Collapse } from "../../components/Collapse";
import { IconAction } from "../../components/IconAction";
import { LoadingButton } from "../../components/LoadingButton";
import { NextForm } from "../../components/NextForm";
import { HUE_CLASS, sweepIndex } from "../../components/look";
import { PILL } from "../../components/Pills";
import { PresetPills } from "../../components/PresetPills";
import { Section } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import m from "../../i18n/en/paymentSettings";
import { useChangeVenue } from "./useChangeVenue";
import { useVenue } from "./useVenue";
import { useVenues } from "./useVenues";

type Props = {
  venueId: number;
  canChange: boolean;
  /** Bumped when someone came here to set it (Today's Get set up, the venue's tiles). */
  editAsked?: number;
};

/** VEN-03: how customers pay, read first; the Owner changes it with the pencil. */
export function PaymentSettings({ venueId, canChange, editAsked }: Props) {
  const { data: venue } = useVenue(venueId);
  const [isEditing, setEditing] = useState(false);
  const [round, setRound] = useState(0);
  const [savedAt, setSavedAt] = useState<number>();
  // Chosen on opening, so the editor doesn't swap under the Owner the moment it saves.
  const [isFirstTime, setFirstTime] = useState(false);
  const edit = () => {
    setRound((count) => count + 1);
    setFirstTime(!!venue && !venue.payAtVenue && !venue.bankAccount);
    setEditing(true);
  };
  // Someone asked to set this up (a tile, a link): open the editor once per ask.
  const [answeredAsk, setAnsweredAsk] = useState<number>();
  if (venue && editAsked && canChange && editAsked !== answeredAsk) {
    setAnsweredAsk(editAsked);
    edit();
  }
  const done = (saved: boolean) => {
    setEditing(false);
    if (saved) setSavedAt(Date.now());
  };

  return (
    <Section
      lively
      hue="money"
      icon={Wallet}
      title={m.title}
      actions={
        canChange &&
        venue &&
        !isEditing && <IconAction icon={Pencil} label={m.change} hint={m.change} onPress={edit} />
      }
    >
      {!venue && (
        <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <Skeleton className="h-40 rounded-2xl" />
          <SkeletonRows label={m.loading} rows={2} tile={false} />
        </div>
      )}
      {venue && (
        <>
          <Collapse isOpen={!isEditing}>
            <div key={savedAt} className={`@container grid gap-4 p-4 ${savedAt ? "tt-saved" : ""}`}>
              <Summary venue={venue} onAddBank={canChange ? edit : undefined} />
              {savedAt && (
                <p
                  role="status"
                  className="inline-flex animate-tt-pop items-center gap-1.5 text-sm"
                >
                  <CircleCheck aria-hidden size={16} className="tt-tone-good tt-tone-text" />
                  {m.saved}
                </p>
              )}
            </div>
          </Collapse>
          {canChange && (
            <Collapse isOpen={isEditing}>
              {isFirstTime ? (
                <PaymentSetup key={round} venue={venue} onDone={done} />
              ) : (
                <PaymentForm key={round} venue={venue} onDone={done} />
              )}
            </Collapse>
          )}
        </>
      )}
    </Section>
  );
}

function Summary({ venue, onAddBank }: { venue: Venue; onAddBank?: () => void }) {
  const cutOff: Fact = {
    icon: CalendarX2,
    label: m.facts.cutOff,
    value:
      venue.cancellationCutOffHours === 0
        ? m.facts.anyTime
        : m.facts.before(m.hours(venue.cancellationCutOffHours)),
    words: m.cutOff(venue.cancellationCutOffHours),
  };
  if (venue.payAtVenue)
    return (
      <div className="grid gap-3 @xl:grid-cols-2">
        <WayCard icon={Store} title={m.payAtVenueLabel} words={m.paysAtVenue} />
        <FactList facts={[cutOff]} />
      </div>
    );
  const facts: Fact[] = [
    {
      icon: Wallet,
      label: m.facts.advance,
      value:
        venue.advancePercent === FULL_AMOUNT_PERCENT
          ? m.facts.full
          : m.facts.advancePercent(venue.advancePercent),
      words:
        venue.advancePercent === FULL_AMOUNT_PERCENT
          ? m.paysFull
          : m.paysAdvance(venue.advancePercent),
    },
    {
      icon: Timer,
      label: m.facts.timeLimit,
      value: m.minutes(venue.paymentTimeLimitMinutes),
      words: m.timeLimit(venue.paymentTimeLimitMinutes),
    },
    cutOff,
    {
      icon: Repeat,
      label: m.facts.series,
      value: m.facts.before(m.days(venue.seriesPaymentDaysBefore)),
      words: m.seriesDays(venue.seriesPaymentDaysBefore),
    },
  ];
  return (
    <div className="grid gap-3 @2xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <BankCard venue={venue} onAdd={onAddBank} />
      <FactList facts={facts} />
    </div>
  );
}

/** The account customers pay into, drawn as a card, with its number one press from the clipboard. */
const NO_BANK =
  "grid min-h-40 content-center justify-items-start gap-1 rounded-2xl border border-dashed border-[color-mix(in_oklab,var(--tt-tone)_55%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone)_6%,var(--tt-panel))] p-5 text-start tt-tone-watch";

function BankCard({ venue, onAdd }: { venue: Venue; onAdd?: () => void }) {
  const account = venue.bankAccount;
  const [copied, setCopied] = useState(false);
  if (!account && onAdd)
    return (
      <button
        type="button"
        onClick={onAdd}
        className={`${NO_BANK} group cursor-pointer outline-none transition-[translate,box-shadow,background-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:bg-[color-mix(in_oklab,var(--tt-tone)_11%,var(--tt-panel))] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98]`}
      >
        <Landmark aria-hidden size={22} className="tt-tone-text" />
        <span className="font-semibold tt-tone-text">{m.noBankAccountYet}</span>
        <span className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 text-sm font-medium text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)] transition-colors duration-(--tt-dur-1) group-hover:bg-[color-mix(in_oklab,var(--accent)_88%,black)]">
          {m.setUp}
          <ArrowRight
            aria-hidden
            size={15}
            className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
          />
        </span>
      </button>
    );
  if (!account)
    return (
      <div className={NO_BANK}>
        <Landmark aria-hidden size={22} className="tt-tone-text" />
        <p className="font-semibold tt-tone-text">{m.noBankAccountYet}</p>
        <p className="text-sm text-muted">{m.ownerAdds}</p>
      </div>
    );
  const copy = async () => {
    await navigator.clipboard?.writeText(account.accountNumber);
    setCopied(true);
  };
  return (
    <div
      className={`relative isolate grid min-h-40 content-between gap-4 overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_30px_-14px_var(--tt-hue)] ${HUE_CLASS.money}`}
      style={{
        background:
          "linear-gradient(135deg, color-mix(in oklab, var(--tt-hue) 80%, white), var(--tt-hue) 45%, color-mix(in oklab, var(--tt-hue) 70%, black))",
      }}
    >
      <span
        aria-hidden
        className="absolute -end-10 -top-12 -z-10 size-40 rounded-full bg-white/10 blur-xl"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="grid">
          <span className="font-semibold">{account.bankName}</span>
          {account.branch && <span className="text-sm text-white/75">{account.branch}</span>}
        </div>
        <Landmark aria-hidden size={22} className="text-white/80" />
      </div>
      <div className="grid gap-1">
        <span className="flex items-center gap-2">
          <span className="text-xl font-semibold tracking-wider tabular-nums">
            {account.accountNumber}
          </span>
          <button
            type="button"
            aria-label={copied ? m.copied : m.copyNumber}
            onClick={copy}
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-white/80 outline-none tt-t1 hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white active:scale-95"
          >
            {copied ? (
              <Check aria-hidden size={16} className="animate-tt-pop" />
            ) : (
              <Copy aria-hidden size={16} />
            )}
          </button>
        </span>
        <span className="text-sm text-white/85">{account.accountName}</span>
      </div>
    </div>
  );
}

function WayCard({ icon: Icon, title, words }: { icon: LucideIcon; title: string; words: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[var(--tt-line)] bg-[color-mix(in_oklab,var(--tt-hue)_6%,var(--tt-panel))] p-5 tt-hue-money">
      <span className="size-12 tt-tile-solid">
        <Icon aria-hidden size={22} />
      </span>
      <div className="grid gap-0.5">
        <span className="text-lg font-semibold">{title}</span>
        <span className="text-sm text-muted">{words}</span>
      </div>
    </div>
  );
}

type Fact = { icon: LucideIcon; label: string; value: string; words: string };

/** Each setting as a big value with a short name; screen readers hear the whole sentence. */
function FactList({ facts }: { facts: Fact[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 tt-sweep">
      {facts.map(({ icon: Icon, label, value, words }, index) => (
        <li
          key={label}
          style={sweepIndex(index)}
          className="grid content-start gap-1 rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] p-3.5 tt-hue-money"
        >
          <span aria-hidden className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Icon size={14} className="text-[var(--tt-hue)]" />
            {label}
          </span>
          <span aria-hidden className="text-lg font-semibold tracking-tight tabular-nums">
            {value}
          </span>
          <span className="sr-only">{words}</span>
        </li>
      ))}
    </ul>
  );
}

const fits =
  (
    field:
      | "advancePercent"
      | "paymentTimeLimitMinutes"
      | "cancellationCutOffHours"
      | "seriesPaymentDaysBefore",
  ) =>
  (value: string) =>
    /^\d+$/.test(value) && CreateVenue.shape[field].safeParse(Number(value)).success;
const isAccountNumber = (value: string) =>
  BankAccountInput.shape.accountNumber.safeParse(value).success;

const ADVANCES = [String(FULL_AMOUNT_PERCENT), "10", "25", "50"];
const TIME_LIMITS = ["10", "20", "30", "60", "120", "1440"];
const CUT_OFFS = ["0", "2", "6", "12", "24", "48"];
const SERIES_DAYS = ["1", "2", "3", "4", "5", "6", "7"];

type Way = "TRANSFER" | "AT_VENUE";

type Values = {
  way: Way;
  bankName: string;
  branch: string;
  accountName: string;
  accountNumber: string;
  advance: string;
  timeLimit: string;
  cutOff: string;
  seriesDays: string;
};
type SetValue = (key: keyof Values) => (value: string) => void;

const valuesOf = (venue: Venue): Values => ({
  way: venue.payAtVenue ? "AT_VENUE" : "TRANSFER",
  bankName: venue.bankAccount?.bankName ?? "",
  branch: venue.bankAccount?.branch ?? "",
  accountName: venue.bankAccount?.accountName ?? "",
  accountNumber: venue.bankAccount?.accountNumber ?? "",
  advance: String(venue.advancePercent),
  timeLimit: String(venue.paymentTimeLimitMinutes),
  cutOff: String(venue.cancellationCutOffHours),
  seriesDays: String(venue.seriesPaymentDaysBefore),
});

// At Pay at Venue the online-payment fields are hidden; their saved values stay untouched.
const bodyOf = (values: Values) =>
  values.way === "AT_VENUE"
    ? { payAtVenue: true, cancellationCutOffHours: Number(values.cutOff) }
    : {
        payAtVenue: false,
        bankAccount: {
          bankName: values.bankName,
          branch: values.branch.trim() || null,
          accountName: values.accountName,
          accountNumber: values.accountNumber,
        },
        advancePercent: Number(values.advance),
        paymentTimeLimitMinutes: Number(values.timeLimit),
        cancellationCutOffHours: Number(values.cutOff),
        seriesPaymentDaysBefore: Number(values.seriesDays),
      };

/** The values and the save shared by the step-by-step setup and the editor. */
function usePaymentDraft(venue: Venue, onDone: (saved: boolean) => void) {
  const changeVenue = useChangeVenue(venue.id);
  const { data: venues } = useVenues();
  const [values, setValues] = useState(() => valuesOf(venue));
  const set: SetValue = (key) => (value) => setValues((current) => ({ ...current, [key]: value }));
  // Bumped when another venue's settings are copied in, so the pill groups start again from them.
  const [copyRound, setCopyRound] = useState(0);
  const copies = (venues ?? []).filter(
    (other) => other.id !== venue.id && other.active && other.bankAccount && !other.payAtVenue,
  );
  const copyFrom = (other: Venue) => {
    setValues((current) => ({ ...valuesOf(other), cutOff: current.cutOff }));
    setCopyRound((count) => count + 1);
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    changeVenue.mutate(
      { path: { id: venue.id }, body: bodyOf(values) },
      { onSuccess: () => onDone(true) },
    );
  };
  return { values, set, copyRound, copies, copyFrom, save, isSaving: changeVenue.isPending };
}

type SetupStep = "way" | "bank" | "rules";

/** PAY-01, PAY-02 the first time: how customers pay, then the account, then the rules. */
function PaymentSetup({ venue, onDone }: { venue: Venue; onDone: (saved: boolean) => void }) {
  const draft = usePaymentDraft(venue, onDone);
  const { values, set } = draft;
  const [step, setStep] = useState<SetupStep>("way");
  const [done, setDone] = useState<Set<SetupStep>>(new Set());
  const [triedBank, setTriedBank] = useState(false);
  const finish =
    (...keys: SetupStep[]) =>
    (next: SetupStep) => {
      setDone((current) => new Set([...current, ...keys]));
      setStep(next);
    };
  const pickWay = (way: Way) => {
    set("way")(way);
    finish("way")(way === "TRANSFER" ? "bank" : "rules");
  };
  const copyFrom = (other: Venue) => {
    draft.copyFrom(other);
    finish("way", "bank")("rules");
  };

  const errors: BankErrors = {
    bankName: values.bankName.trim() ? undefined : m.setup.bankMissing,
    accountName: values.accountName.trim() ? undefined : m.setup.accountNameMissing,
    accountNumber: !values.accountNumber.trim()
      ? m.setup.accountNumberMissing
      : isAccountNumber(values.accountNumber)
        ? undefined
        : m.accountNumberInvalid,
  };
  const cancel = (
    <Button variant="secondary" onPress={() => onDone(false)}>
      {m.cancel}
    </Button>
  );
  const isTransfer = values.way === "TRANSFER";

  const steps: FlowStep<SetupStep>[] = [
    {
      key: "way",
      title: m.setup.way,
      answer: done.has("way")
        ? {
            id: values.way,
            icon: isTransfer ? Landmark : Store,
            label: isTransfer ? m.byTransfer : m.payAtVenueLabel,
          }
        : undefined,
      body: () => (
        <div className="grid gap-4">
          <div role="group" aria-label={m.howLabel} className="grid gap-2 sm:grid-cols-2">
            <WayButton
              icon={Landmark}
              title={m.byTransfer}
              hint={m.byTransferHint}
              isPicked={done.has("way") && isTransfer}
              onPress={() => pickWay("TRANSFER")}
            />
            <WayButton
              icon={Store}
              title={m.payAtVenueLabel}
              hint={m.atVenueHint}
              isPicked={done.has("way") && !isTransfer}
              onPress={() => pickWay("AT_VENUE")}
            />
          </div>
          <CopyChips copies={draft.copies} onCopy={copyFrom} />
          <div>{cancel}</div>
        </div>
      ),
    },
    ...(isTransfer
      ? [
          {
            key: "bank" as const,
            title: m.setup.bank,
            answer: done.has("bank")
              ? {
                  id: `${values.bankName}${values.accountNumber}`,
                  icon: CreditCard,
                  label: values.bankName,
                }
              : undefined,
            body: () => (
              <NextForm
                isValid={!errors.bankName && !errors.accountName && !errors.accountNumber}
                onTried={() => setTriedBank(true)}
                onNext={() => finish("bank")("rules")}
                after={cancel}
              >
                <BankFields values={values} set={set} errors={triedBank ? errors : {}} />
              </NextForm>
            ),
          },
        ]
      : []),
    {
      key: "rules",
      title: isTransfer ? m.setup.rules : m.setup.cutOff,
      body: () => (
        <Form key={draft.copyRound} className="grid gap-6" onSubmit={draft.save}>
          {isTransfer && <RuleFields values={values} set={set} />}
          <CutOffField values={values} set={set} />
          <div className="flex flex-wrap items-center gap-2">
            <LoadingButton type="submit" isPending={draft.isSaving}>
              {m.save}
            </LoadingButton>
            {cancel}
          </div>
        </Form>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-5">
      <StepFlow
        steps={steps}
        current={step}
        onGo={setStep}
        answersLabel={m.setup.answers}
        changeLabel={m.setup.change}
      />
    </div>
  );
}

/** PAY-01, PAY-02 once set: every setting in view, pre-picked, to change one or two. */
function PaymentForm({ venue, onDone }: { venue: Venue; onDone: (saved: boolean) => void }) {
  const draft = usePaymentDraft(venue, onDone);
  const { values, set } = draft;
  const isTransfer = values.way === "TRANSFER";
  const isChanged = JSON.stringify(bodyOf(values)) !== JSON.stringify(bodyOf(valuesOf(venue)));

  return (
    <Form className="grid gap-6 p-4" onSubmit={draft.save}>
      <RadioGroup
        name="way"
        value={values.way}
        onChange={(value) => set("way")(value)}
        className="grid gap-2"
      >
        <Label>{m.howLabel}</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          <WayChoice
            value="TRANSFER"
            icon={Landmark}
            title={m.byTransfer}
            hint={m.byTransferHint}
          />
          <WayChoice value="AT_VENUE" icon={Store} title={m.payAtVenueLabel} hint={m.atVenueHint} />
        </div>
      </RadioGroup>

      {/* One block, so the folded part leaves no gap of its own behind. */}
      <div>
        <Collapse isOpen={isTransfer}>
          <div key={draft.copyRound} className="grid gap-6 pb-6">
            <CopyChips copies={draft.copies} onCopy={draft.copyFrom} />
            <fieldset className="grid gap-4">
              <legend className="mb-3 inline-flex items-center gap-2 font-medium">
                <Landmark aria-hidden size={16} className="text-muted" />
                {m.bankTitle}
              </legend>
              <BankFields values={values} set={set} isAsked={isTransfer} />
            </fieldset>
            <RuleFields values={values} set={set} isAsked={isTransfer} />
          </div>
        </Collapse>
        <CutOffField values={values} set={set} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--tt-line)] pt-4">
        <LoadingButton type="submit" isPending={draft.isSaving}>
          {m.save}
        </LoadingButton>
        <Button variant="secondary" onPress={() => onDone(false)}>
          {m.cancel}
        </Button>
        {isChanged && (
          <span className="ms-1 inline-flex animate-tt-pop items-center gap-2 text-sm tt-tone-watch">
            <span className="tt-dot" />
            <span className="tt-tone-text">{m.unsaved}</span>
          </span>
        )}
      </div>
    </Form>
  );
}

type BankErrors = Partial<Record<"bankName" | "accountName" | "accountNumber", string>>;

type FieldsProps = {
  values: Values;
  set: SetValue;
  /** False while folded away, so a hidden field never stops the save. */
  isAsked?: boolean;
};

/**
 * The bank, account name, number and branch. With `errors` the step shows the errors it worked
 * out; without, each field checks itself when the form is saved.
 */
function BankFields({
  values,
  set,
  isAsked = true,
  errors,
}: FieldsProps & { errors?: BankErrors }) {
  const own = !errors;
  return (
    <>
      <PresetPills
        name="bankName"
        label={m.bankNameLabel}
        presets={m.banks.map((bank) => ({ value: bank, label: bank }))}
        value={values.bankName}
        onChange={set("bankName")}
        otherLabel={m.otherBank}
        fieldLabel={m.otherBank}
        validate={(value) => (!isAsked || value.trim() ? null : m.bankNameLabel)}
        inputMode="text"
        error={errors?.bankName}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          name="accountName"
          isRequired={isAsked}
          value={values.accountName}
          onChange={set("accountName")}
          isInvalid={own ? undefined : !!errors.accountName}
        >
          <Label>{m.accountNameLabel}</Label>
          <Input />
          <FieldError>{errors?.accountName}</FieldError>
        </TextField>
        <TextField
          name="accountNumber"
          isRequired={isAsked}
          value={values.accountNumber}
          onChange={set("accountNumber")}
          validate={
            own
              ? (value) => (!isAsked || isAccountNumber(value) ? null : m.accountNumberInvalid)
              : undefined
          }
          isInvalid={own ? undefined : !!errors.accountNumber}
        >
          <Label>{m.accountNumberLabel}</Label>
          <Input inputMode="numeric" className="tabular-nums" />
          <FieldError>{errors?.accountNumber}</FieldError>
        </TextField>
        <TextField name="branch" value={values.branch} onChange={set("branch")}>
          <Label>{m.branchLabel}</Label>
          <Input />
        </TextField>
      </div>
    </>
  );
}

/** What is paid when booking online, the time to send a receipt and the Repeat Series days. */
function RuleFields({ values, set, isAsked = true }: FieldsProps) {
  return (
    <>
      <PresetPills
        name="advancePercent"
        label={m.advanceChoiceLabel}
        presets={ADVANCES.map((value) => ({
          value,
          label: Number(value) === FULL_AMOUNT_PERCENT ? m.full : m.percent(Number(value)),
        }))}
        value={values.advance}
        onChange={set("advance")}
        otherLabel={m.other}
        fieldLabel={m.advancePercentLabel}
        validate={(value) =>
          !isAsked || (fits("advancePercent")(value) && Number(value) < FULL_AMOUNT_PERCENT)
            ? null
            : m.advancePercentInvalid
        }
      />
      <PresetPills
        name="paymentTimeLimitMinutes"
        label={m.timeLabel}
        presets={TIME_LIMITS.map((value) => ({ value, label: m.minutes(Number(value)) }))}
        value={values.timeLimit}
        onChange={set("timeLimit")}
        otherLabel={m.other}
        fieldLabel={m.timeLimitLabel}
        validate={(value) =>
          !isAsked || fits("paymentTimeLimitMinutes")(value) ? null : m.timeLimitInvalid
        }
      />
      <SeriesDays value={values.seriesDays} onChange={set("seriesDays")} />
    </>
  );
}

function CutOffField({ values, set }: FieldsProps) {
  return (
    <PresetPills
      name="cancellationCutOffHours"
      label={m.cutOffChoiceLabel}
      presets={CUT_OFFS.map((value) => ({
        value,
        label: value === "0" ? m.noCutOff : m.facts.before(m.hours(Number(value))),
      }))}
      value={values.cutOff}
      onChange={set("cutOff")}
      otherLabel={m.other}
      fieldLabel={m.cutOffLabel}
      validate={(value) => (fits("cancellationCutOffHours")(value) ? null : m.cutOffInvalid)}
    />
  );
}

/** Another venue's settings, one press to fill everything but this venue's cut-off. */
function CopyChips({ copies, onCopy }: { copies: Venue[]; onCopy: (other: Venue) => void }) {
  if (copies.length === 0) return null;
  return (
    <div role="group" aria-label={m.copyLabel} className="flex flex-wrap gap-1.5">
      {copies.map((other) => (
        <button
          key={other.id}
          type="button"
          onClick={() => onCopy(other)}
          className="inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[var(--tt-line-strong)] px-3 text-xs font-medium text-muted outline-none tt-t1 pointer-coarse:h-11 pointer-coarse:px-4 pointer-coarse:text-sm hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97]"
        >
          <CopyPlus aria-hidden size={14} className="shrink-0" />
          <span className="truncate">{m.likeVenue(other.name)}</span>
        </button>
      ))}
    </div>
  );
}

const WAY_CARD =
  "group flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-start outline-none tt-hue-money transition-[background-color,border-color,translate,box-shadow,scale] duration-(--tt-dur-2) ease-(--tt-ease) focus-visible:ring-2 focus-visible:ring-focus";

/** A way to pay as a card: in the setup a press answers and moves on. */
function WayButton({
  icon: Icon,
  title,
  hint,
  isPicked,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  isPicked: boolean;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      onClick={onPress}
      className={`${WAY_CARD} min-h-20 hover:-translate-y-0.5 hover:border-accent hover:shadow-[var(--tt-shadow-raised)] active:scale-[0.98] ${isPicked ? "border-accent bg-accent-soft" : "border-[var(--tt-line)] bg-[var(--tt-panel)]"}`}
    >
      <WayFace icon={Icon} title={title} hint={hint} />
      <ArrowRight
        aria-hidden
        size={18}
        className="ms-auto shrink-0 text-muted transition-[translate,color] duration-(--tt-dur-2) group-hover:translate-x-0.5 group-hover:text-accent"
      />
    </button>
  );
}

function WayChoice({
  value,
  icon,
  title,
  hint,
}: {
  value: Way;
  icon: LucideIcon;
  title: string;
  hint: string;
}) {
  return (
    <Radio
      value={value}
      className={`${WAY_CARD} border-[var(--tt-line)] bg-[var(--tt-panel)] hover:bg-[var(--tt-hover)] data-focus-visible:ring-2 data-focus-visible:ring-focus data-pressed:scale-[0.99] data-selected:border-accent data-selected:bg-accent-soft`}
    >
      <WayFace icon={icon} title={title} hint={hint} />
    </Radio>
  );
}

function WayFace({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint: string }) {
  return (
    <>
      <span className="size-10 tt-tile-solid transition-transform duration-(--tt-dur-2) group-hover:scale-105 group-aria-pressed:scale-105 group-data-selected:scale-105">
        <Icon aria-hidden size={19} />
      </span>
      <span className="grid gap-0.5">
        <span className="font-semibold">{title}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </>
  );
}

function SeriesDays({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <RadioGroup
      name="seriesPaymentDaysBefore"
      orientation="horizontal"
      value={value}
      onChange={onChange}
      className="grid gap-2"
    >
      <Label>{m.seriesLabel}</Label>
      <div className="flex flex-wrap items-center gap-1.5">
        {SERIES_DAYS.map((days) => (
          <Radio
            key={days}
            value={days}
            aria-label={m.facts.before(m.days(Number(days)))}
            className={`${PILL} min-w-9 justify-center px-0! tabular-nums pointer-coarse:min-w-11`}
          >
            {days}
          </Radio>
        ))}
        <span aria-hidden className="ms-1 text-sm text-muted">
          {m.daysBefore}
        </span>
      </div>
    </RadioGroup>
  );
}
