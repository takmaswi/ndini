const CIRCLE_KEY = "ndini.companion.circle";
const LOCK_KEY = "ndini.companion.locked";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function getCompanionCircle(): string | null {
  return storage()?.getItem(CIRCLE_KEY) ?? null;
}

export function setCompanionCircle(circleId: string): void {
  storage()?.setItem(CIRCLE_KEY, circleId);
}

/** While locked, opening the installed app goes straight to the Companion. */
export function setCompanionLocked(locked: boolean): void {
  if (locked) storage()?.setItem(LOCK_KEY, "1");
  else storage()?.removeItem(LOCK_KEY);
}

export function isCompanionDevice(): boolean {
  return storage()?.getItem(LOCK_KEY) === "1" && Boolean(getCompanionCircle());
}
