// The Circle PIN stops the Companion screen being closed by accident.
// It is stored as a salted SHA-256 hash so it can be checked offline on the tablet.

export const PIN_RE = /^[0-9]{4,6}$/;

export function isValidPin(pin: string): boolean {
  return PIN_RE.test(pin);
}

export async function hashPin(circleId: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`ndini:${circleId}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function checkPin(circleId: string, pin: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash || !isValidPin(pin)) return false;
  return (await hashPin(circleId, pin)) === hash;
}
