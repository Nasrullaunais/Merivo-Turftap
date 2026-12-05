export const nowStamp = (): string =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const uid = (): string => crypto.randomUUID();
