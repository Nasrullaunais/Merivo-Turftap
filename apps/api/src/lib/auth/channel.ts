import type { Channel } from "@turftap/contract";

import { httpErrors } from "../errors";
import type { Actor, AuthContext } from "./context";

const CHANNEL_OF: Partial<Record<Actor, Channel>> = {
  customer: "PORTAL",
  assistant: "ASSISTANT",
  staff: "CONSOLE",
  platform_admin: "CONSOLE",
};

/** SUM-05: where a booking or membership is being made, from who makes it, never the request. */
export function channelOf(auth: AuthContext): Channel {
  const channel = CHANNEL_OF[auth.actor];
  if (!channel) throw httpErrors.notAllowed();
  return channel;
}
