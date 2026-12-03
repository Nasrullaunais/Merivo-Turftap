import type { Caller } from "../auth/context";

/** `callerNow` works the caller out again without the access cache, for a stream that stays open. */
export type AppEnv = { Variables: { caller: Caller; callerNow: () => Promise<Caller> } };
