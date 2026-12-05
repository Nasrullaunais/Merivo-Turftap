// The messages piling up on the owner's phone in scene 1, and how TurfTap settles each one.

export const MESSAGES = [
  { from: "Kasun", text: "machan is the court free at 8?", handled: "Court A booked · 8 pm" },
  { from: "Nimali", text: "sent the money, pls check 🙏", handled: "Payment accepted" },
  { from: "+94 77 418 2290", text: "📷 Photo", handled: "Receipt checked" },
  { from: "Ruwan", text: "can we change to 7 instead?", handled: "Moved to 7 pm" },
  { from: "Dilan", text: "bro did u get my transfer??", handled: "Advance received" },
];

export function ChatIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <rect width="40" height="40" rx="10" fill="#22c55e" />
      <path
        d="M20 9c-6.4 0-11.5 4.5-11.5 10.1 0 3.1 1.6 5.9 4.1 7.8L11.5 32l5.6-2.8c.9.2 1.9.3 2.9.3 6.4 0 11.5-4.5 11.5-10.1S26.4 9 20 9z"
        fill="white"
      />
    </svg>
  );
}
