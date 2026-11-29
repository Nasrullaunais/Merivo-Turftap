import type { Channel } from "@turftap/contract";

import { CHANNEL_LOOK } from "./channelLook";

/** A Channel's icon and name, so it reads the same wherever it shows. */
export function ChannelLabel({ channel, size = 14 }: { channel: Channel; size?: number }) {
  const { icon: Icon, label } = CHANNEL_LOOK[channel];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon aria-hidden size={size} />
      {label}
    </span>
  );
}
