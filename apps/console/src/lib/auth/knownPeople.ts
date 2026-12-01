import type { Me } from "@turftap/contract";

const STORAGE_KEY = "turftap.knownPeople";
const MAX_KNOWN = 4;

/** Someone who signed in on this device before, offered on the sign-in page in one press. */
export type KnownPerson = { phone: string; name: string | null };

const isKnownPerson = (value: unknown): value is KnownPerson =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as KnownPerson).phone === "string" &&
  ((value as KnownPerson).name === null || typeof (value as KnownPerson).name === "string");

export function knownPeople(): KnownPerson[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter(isKnownPerson).slice(0, MAX_KNOWN) : [];
  } catch {
    return [];
  }
}

const save = (people: KnownPerson[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(people.slice(0, MAX_KNOWN)));

/** Puts the person first. Someone with no access yet isn't kept: their number may be a typo. */
export function rememberPerson(me: Me): void {
  if (me.tenants.length === 0 && !me.isPlatformAdmin) return;
  const others = knownPeople().filter((person) => person.phone !== me.phone);
  save([{ phone: me.phone, name: me.name }, ...others]);
}

export function forgetPerson(phone: string): KnownPerson[] {
  const left = knownPeople().filter((person) => person.phone !== phone);
  save(left);
  return left;
}
