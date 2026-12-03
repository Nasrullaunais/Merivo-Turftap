import { Alert, Description, FieldError, Input, Label, TextField } from "@heroui/react";
import { PhoneInput, phoneShown, StaffName, type StaffRole } from "@turftap/contract";
import type { Staff, Venue } from "@turftap/contract/client";
import { ApiError } from "@turftap/ui";
import { Layers, MapPin, Phone, UserPlus, UserRound } from "lucide-react";
import { useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import { NextForm } from "../../components/NextForm";
import { SmoothHeight } from "../../components/SmoothHeight";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { ROLE_ICONS } from "../../components/roleLook";
import { RoleBlock } from "./StaffActions";
import { StaffFace } from "./StaffFace";
import { RoleCards } from "./RoleCards";
import { ReachStrip } from "./RoleReach";
import { staffWithPhone, whoIs } from "./staffModel";
import { TellThem } from "./TellThem";
import { useAddStaff } from "./useAddStaff";
import { EVERY_VENUE, NO_VENUE, type VenueAccess } from "./venueAccess";
import { VenueAccessFields } from "./VenueAccessFields";
import { VenueChips } from "./VenueChips";

type Step = "phone" | "name" | "role" | "venues" | "check";

type Props = {
  tenantName: string;
  /** Who is staff already, so a number already here is caught as it is typed. */
  staff: Staff[];
  venues: Venue[] | undefined;
  /** The page clears its filters, so the new card is in view when it lands. */
  onAdded: (person: Staff) => void;
  onDone: () => void;
};

/**
 * SIG-03, SIG-06: their number and name, what they will do, where, then add them and hand over
 * the sign-in link.
 * The venue question is asked only when there is more than one venue to choose from.
 */
export function AddStaffFlow({ tenantName, staff, venues, onAdded, onDone }: Props) {
  const addStaff = useAddStaff();
  const [round, setRound] = useState(0);
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<StaffRole>();
  const [access, setAccess] = useState<VenueAccess>(NO_VENUE);
  const [done, setDone] = useState<Set<Step>>(new Set());
  const [tried, setTried] = useState<Set<Step>>(new Set());
  const [added, setAdded] = useState<Staff>();

  const activeVenues = venues?.filter((venue) => venue.active);
  const asksVenues = role !== "OWNER" && (!activeVenues || activeVenues.length > 1);
  const already = staffWithPhone(staff, phone);
  const phoneError = !PhoneInput.safeParse(phone).success
    ? m.phoneInvalid
    : already && m.alreadyStaff(whoIs(already), tenants.roles[already.role]);
  const nameOk = StaffName.safeParse(name).success;
  const sentAccess = role === "OWNER" || !asksVenues ? EVERY_VENUE : access;

  // After an answer, the first question still open; once all are answered, the check.
  const finish = (key: Step, withVenues = asksVenues) => {
    const answered = new Set(done).add(key);
    setDone(answered);
    const open: Step[] = ["phone", "name", "role", ...(withVenues ? (["venues"] as const) : [])];
    setStep(open.find((each) => !answered.has(each)) ?? "check");
  };
  const pickRole = (picked: StaffRole) => {
    setRole(picked);
    finish("role", picked !== "OWNER" && (!activeVenues || activeVenues.length > 1));
  };

  const startAgain = () => {
    addStaff.reset();
    setAdded(undefined);
    setPhone("");
    setName("");
    setRole(undefined);
    setAccess(NO_VENUE);
    setDone(new Set());
    setTried(new Set());
    setStep("phone");
    setRound((count) => count + 1);
  };

  const submit = () =>
    addStaff.mutate(
      { body: { phone, name, role: role!, ...sentAccess } },
      {
        onSuccess: (reply) => {
          setAdded(reply.data);
          onAdded(reply.data);
        },
      },
    );

  const venueNames = new Map(venues?.map((venue) => [venue.id, venue.name]));
  const steps: FlowStep<Step>[] = [
    {
      key: "phone",
      title: m.flow.steps.phone,
      answer: done.has("phone") ? { id: phone, icon: Phone, label: phoneShown(phone) } : undefined,
      body: () => (
        <NextForm
          isValid={!phoneError}
          onTried={() => setTried((current) => new Set(current).add("phone"))}
          onNext={() => finish("phone")}
        >
          <TextField
            name="phone"
            type="tel"
            isRequired
            autoFocus
            value={phone}
            onChange={(typed) => {
              setPhone(typed);
              addStaff.reset();
            }}
            isInvalid={!!already || (tried.has("phone") && !!phoneError)}
            className="sm:max-w-80"
          >
            <Label>{m.phoneLabel}</Label>
            <Input placeholder="077 123 4567" inputMode="tel" className="text-lg tabular-nums" />
            <FieldError>{phoneError}</FieldError>
          </TextField>
        </NextForm>
      ),
    },
    {
      key: "name",
      title: m.flow.steps.name,
      answer: done.has("name") ? { id: name, icon: UserRound, label: name.trim() } : undefined,
      body: () => (
        <NextForm
          isValid={nameOk}
          onTried={() => setTried((current) => new Set(current).add("name"))}
          onNext={() => finish("name")}
        >
          <div className="flex items-start gap-3">
            <span className="mt-7 grid">
              <StaffFace key={nameOk ? "named" : "unnamed"} name={nameOk ? name : null} size={40} />
            </span>
            <TextField
              name="name"
              isRequired
              autoFocus
              autoComplete="off"
              value={name}
              onChange={setName}
              isInvalid={tried.has("name") && !nameOk}
              className="min-w-0 flex-1 sm:max-w-80"
            >
              <Label>{m.nameLabel}</Label>
              <Input placeholder="Nadeesha Perera" className="text-lg" />
              <Description>{m.nameHint}</Description>
              <FieldError>{m.nameMissing}</FieldError>
            </TextField>
          </div>
        </NextForm>
      ),
    },
    {
      key: "role",
      title: m.flow.steps.role,
      answer:
        done.has("role") && role
          ? { id: role, icon: ROLE_ICONS[role], label: tenants.roles[role] }
          : undefined,
      body: () => <RoleCards picked={role} onPick={pickRole} />,
    },
    ...(asksVenues
      ? [
          {
            key: "venues" as const,
            title: m.flow.steps.venues,
            answer: done.has("venues")
              ? {
                  id: JSON.stringify(access),
                  icon: access.allVenues ? Layers : MapPin,
                  label: access.allVenues
                    ? m.allVenues
                    : access.venueIds.length === 1
                      ? (venueNames.get(access.venueIds[0]!) ?? m.flow.someVenues(1))
                      : m.flow.someVenues(access.venueIds.length),
                }
              : undefined,
            body: () => (
              <NextForm
                isValid={access.allVenues || access.venueIds.length > 0}
                onTried={() => setTried((current) => new Set(current).add("venues"))}
                onNext={() => finish("venues")}
              >
                <VenueAccessFields
                  value={access}
                  venues={venues}
                  isWide
                  isInvalid={tried.has("venues")}
                  onChange={(next) => {
                    setAccess(next);
                    if (next.allVenues) finish("venues");
                  }}
                />
              </NextForm>
            ),
          },
        ]
      : []),
    {
      key: "check",
      title: m.flow.steps.check,
      body: () =>
        role ? (
          <div className="grid gap-5">
            <NewStaffCard
              phone={phone}
              name={name.trim()}
              role={role}
              access={sentAccess}
              venues={venues}
            />
            {addStaff.error instanceof ApiError && (
              <Alert status="danger" role="alert" className="animate-tt-rise">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{addStaff.error.message}</Alert.Title>
                </Alert.Content>
              </Alert>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <LoadingButton icon={UserPlus} isPending={addStaff.isPending} onPress={submit}>
                {m.submit}
              </LoadingButton>
              <span className="text-sm text-muted">{m.flow.thenTell}</span>
            </div>
          </div>
        ) : null,
    },
  ];

  return (
    <SmoothHeight>
      {added ? (
        <TellThem
          person={added}
          tenantName={tenantName}
          isNew
          onAddAnother={startAgain}
          onDone={onDone}
        />
      ) : (
        <StepFlow
          key={round}
          steps={steps}
          current={step}
          onGo={setStep}
          answersLabel={m.flow.answers}
          changeLabel={m.flow.change}
        />
      )}
    </SmoothHeight>
  );
}

type CardProps = {
  phone: string;
  name: string;
  role: StaffRole;
  access: VenueAccess;
  venues: Venue[] | undefined;
};

/** Their card as it will land on the Staff page, before they are added. */
function NewStaffCard({ phone, name, role, access, venues }: CardProps) {
  return (
    <section
      aria-label={name}
      className="relative isolate grid overflow-hidden rounded-[20px] border border-[var(--tt-line)] bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)]"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 tt-glow tt-hue-people"
      />
      <div className="flex items-center gap-3 p-4 pb-3">
        <StaffFace name={name} size={48} />
        <span className="grid min-w-0">
          <span className="truncate text-lg font-semibold tracking-tight">{name}</span>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted tabular-nums">
            <Phone aria-hidden size={13} />
            {phoneShown(phone)}
          </span>
        </span>
      </div>
      <div className="grid gap-3 px-4 pb-4">
        <RoleBlock role={role} />
        <ReachStrip role={role} className="ps-1" />
      </div>
      <footer className="flex min-h-14 items-center border-t border-[var(--tt-line)] px-4 py-2.5">
        <VenueChips access={access} venues={venues} />
      </footer>
    </section>
  );
}
