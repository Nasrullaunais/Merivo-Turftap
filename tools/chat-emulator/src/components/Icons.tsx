interface IconProps {
  size?: number;
  className?: string;
}

const filled = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  className,
  "aria-hidden": true,
});

export const BackIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </svg>
);

export const VideoIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
  </svg>
);

export const CallIcon = ({ size = 22, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.98.98 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" />
  </svg>
);

export const MoreIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <circle cx="12" cy="5.5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="18.5" r="2" />
  </svg>
);

export const EmojiIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18.2a8.2 8.2 0 1 1 0-16.4 8.2 8.2 0 0 1 0 16.4z" />
    <circle cx="8.6" cy="9.6" r="1.4" />
    <circle cx="15.4" cy="9.6" r="1.4" />
    <path d="M12 17.6c2.3 0 4.3-1.4 5.1-3.5H6.9c.8 2.1 2.8 3.5 5.1 3.5z" />
  </svg>
);

export const KeyboardIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z" />
  </svg>
);

export const AttachIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path
      transform="rotate(45 12 12)"
      d="M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6H10v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6h-1.5z"
    />
  </svg>
);

export const CameraIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <circle cx="12" cy="12.5" r="3.2" />
    <path d="M9 2.5 7.17 4.5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-12c0-1.1-.9-2-2-2h-3.17L15 2.5H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z" />
  </svg>
);

export const MicIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
  </svg>
);

export const SendIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M3.4 20.4 21.5 12 3.4 3.6 3.4 10.1 16.4 12 3.4 13.9z" />
  </svg>
);

export const ReplyIcon = ({ size = 18, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
  </svg>
);

export const ListIcon = ({ size = 20, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <circle cx="4" cy="6" r="1.5" />
    <circle cx="4" cy="12" r="1.5" />
    <circle cx="4" cy="18" r="1.5" />
    <path d="M7 5h14v2H7zm0 6h14v2H7zm0 6h14v2H7z" />
  </svg>
);

export const CloseIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </svg>
);

export const DownIcon = ({ size = 24, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
  </svg>
);

export const LockIcon = ({ size = 12, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9V6z" />
  </svg>
);

export const DocumentIcon = ({ size = 30, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.89 2 2 2h12a2 2 0 0 0 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
  </svg>
);

export const StoreIcon = ({ size = 22, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z" />
  </svg>
);

export const TrashIcon = ({ size = 22, className }: IconProps) => (
  <svg {...filled(size, className)}>
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
  </svg>
);

const tick = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const DoubleTickIcon = ({ className }: IconProps) => (
  <svg width="17" height="11" viewBox="0 0 17 11" className={className} aria-hidden="true">
    <path {...tick} d="M1 5.8 4.3 9 11 1.8" />
    <path {...tick} d="M7.6 8.4 8.3 9 15 1.8" />
  </svg>
);

export const ClockIcon = ({ className }: IconProps) => (
  <svg width="13" height="13" viewBox="0 0 13 13" className={className} aria-hidden="true">
    <circle {...tick} strokeWidth={1.3} cx="6.5" cy="6.5" r="5.2" />
    <path {...tick} strokeWidth={1.3} d="M6.5 3.6v3l2 1.3" />
  </svg>
);

export const FailedIcon = ({ className }: IconProps) => (
  <svg width="15" height="15" viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="currentColor" />
    <path d="M11 6.5h2v7h-2zm0 9h2v2h-2z" fill="#fff" />
  </svg>
);
