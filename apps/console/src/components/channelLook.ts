import type { Channel } from "@turftap/contract";
import { Bot, ConciergeBell, Globe, type LucideIcon } from "lucide-react";

import m from "../i18n/en/channels";

/** Each Channel's icon and name (SUM-05). The names live in `i18n/en/channels.ts`. */
export const CHANNEL_LOOK: Record<Channel, { icon: LucideIcon; label: string }> = {
  PORTAL: { icon: Globe, label: m.PORTAL },
  ASSISTANT: { icon: Bot, label: m.ASSISTANT },
  CONSOLE: { icon: ConciergeBell, label: m.CONSOLE },
};
