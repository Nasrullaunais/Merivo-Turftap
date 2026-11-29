import type { Channel } from "@turftap/contract";

/** Where a booking or membership was made (SUM-05), in the glossary's words. */
export default {
  PORTAL: "Customer Portal",
  ASSISTANT: "Assistant",
  CONSOLE: "Staff Console",
} satisfies Record<Channel, string>;
