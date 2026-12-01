import { Button, FieldError, Form, Input, Label, Skeleton, TextField } from "@heroui/react";
import { BankAccountInput, CreateVenue, FULL_AMOUNT_PERCENT } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import {
  CalendarX2,
  Check,
  CircleCheck,
  Copy,
  CopyPlus,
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
import { HUE_CLASS, sweepIndex } from "../../components/look";
import { PILL } from "../../components/Pills";
import { PresetPills } from "../../components/PresetPills";
import { Section } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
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
  const edit = () => {
    setRound((count) => count + 1);
    setEditing(true);
  };
  // Someone asked to set this up (a tile, a link): open the editor once per ask.
  const [answeredAsk, setAnsweredAsk] = useState<number>();
  if (editAsked && canChange && editAsked !== answeredAsk) {
    setAnsweredAsk(editAsked);
    setRound((count) => count + 1);
    setEditing(true);
  }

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
              <Summary venue={venue} />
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
              <PaymentForm
                key={round}
                venue={venue}
                onDone={(saved) => {
                  setEditing(false);
                  if (saved) setSavedAt(Date.now());
                }}
              />
            </Collapse>
          )}
        </>
      )}
    </Section>
  );
}

function Summary({ venue }: { venue: Venue }) {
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
      <BankCard venue={venue} />
      <FactList facts={facts} />
    </div>
  );
}

/** The account customers pay into, drawn as a card, with its number one press from the clipboard. */
function BankCard({ venue }: { venue: Venue }) {
  const account = venue.bankAccount;
  const [copied, setCopied] = useState(false);
  if (!account)
    return (
      <div className="grid min-h-40 content-center justify-items-start gap-1 rounded-2xl border border-dashed border-[color-mix(in_oklab,var(--tt-tone)_55%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone)_6%,var(--tt-panel))] p-5 tt-tone-watch">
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

function PaymentForm({ venue, onDone }: { venue: Venue; onDone: (saved: boolean) => void }) {
  const changeVenue = useChangeVenue(venue.id);
  const { data: venues } = useVenues();
  const [values, setValues] = useState(() => valuesOf(venue));
  const set = (key: keyof Values) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  // Bumped when another venue's settings are copied in, so the pill groups start again from them.
  const [copyRound, setCopyRound] = useState(0);

  const copies = (venues ?? []).filter(
    (other) => other.id !== venue.id && other.active && other.bankAccount && !other.payAtVenue,
  );
  const copyFrom = (other: Venue) => {
    setValues((current) => ({ ...valuesOf(other), cutOff: current.cutOff }));
    setCopyRound((count) => count + 1);
  };
  const isChanged = JSON.stringify(bodyOf(values)) !== JSON.stringify(bodyOf(valuesOf(venue)));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    changeVenue.mutate(
      { path: { id: venue.id }, body: bodyOf(values) },
      { onSuccess: () => onDone(true) },
    );
  };

  return (
    <Form className="grid gap-6 p-4" onSubmit={submit}>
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

      {values.way === "TRANSFER" && (
        <div key={copyRound} className="grid animate-tt-rise gap-6">
          {copies.length > 0 && (
            <div role="group" aria-label={m.copyLabel} className="flex flex-wrap gap-1.5">
              {copies.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => copyFrom(other)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[var(--tt-line-strong)] px-3 text-xs font-medium text-muted outline-none tt-t1 hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97]"
                >
                  <CopyPlus aria-hidden size={14} />
                  {m.likeVenue(other.name)}
                </button>
              ))}
            </div>
          )}
          <fieldset className="grid gap-4">
            <legend className="mb-3 inline-flex items-center gap-2 font-medium">
              <Landmark aria-hidden size={16} className="text-muted" />
              {m.bankTitle}
            </legend>
            <PresetPills
              name="bankName"
              label={m.bankNameLabel}
              presets={m.banks.map((bank) => ({ value: bank, label: bank }))}
              value={values.bankName}
              onChange={set("bankName")}
              otherLabel={m.otherBank}
              fieldLabel={m.otherBank}
              validate={(value) => (value.trim() ? null : m.bankNameLabel)}
              inputMode="text"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                name="accountName"
                isRequired
                value={values.accountName}
                onChange={set("accountName")}
              >
                <Label>{m.accountNameLabel}</Label>
                <Input />
                <FieldError />
              </TextField>
              <TextField
                name="accountNumber"
                isRequired
                value={values.accountNumber}
                onChange={set("accountNumber")}
                validate={(value) => (isAccountNumber(value) ? null : m.accountNumberInvalid)}
              >
                <Label>{m.accountNumberLabel}</Label>
                <Input inputMode="numeric" className="tabular-nums" />
                <FieldError />
              </TextField>
              <TextField name="branch" value={values.branch} onChange={set("branch")}>
                <Label>{m.branchLabel}</Label>
                <Input />
              </TextField>
            </div>
          </fieldset>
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
              fits("advancePercent")(value) && Number(value) < FULL_AMOUNT_PERCENT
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
              fits("paymentTimeLimitMinutes")(value) ? null : m.timeLimitInvalid
            }
          />
          <SeriesDays value={values.seriesDays} onChange={set("seriesDays")} />
        </div>
      )}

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

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--tt-line)] pt-4">
        <LoadingButton type="submit" isPending={changeVenue.isPending}>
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

function WayChoice({
  value,
  icon: Icon,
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
      className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] p-3.5 outline-none tt-t1 tt-hue-money hover:bg-[var(--tt-hover)] data-focus-visible:ring-2 data-focus-visible:ring-focus data-pressed:scale-[0.99] data-selected:border-accent data-selected:bg-accent-soft"
    >
      <span className="size-10 tt-tile-solid transition-transform duration-(--tt-dur-2) group-data-selected:scale-105">
        <Icon aria-hidden size={19} />
      </span>
      <span className="grid gap-0.5">
        <span className="font-semibold">{title}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </Radio>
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
      <div className="flex flex-wrap gap-1.5">
        {SERIES_DAYS.map((days) => (
          <Radio key={days} value={days} className={`${PILL} tabular-nums`}>
            {m.facts.before(m.days(Number(days)))}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}
