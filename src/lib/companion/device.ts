const DEVICE_KEY = "ndini.companion.circle";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function getCompanionCircle(): string | null {
  return storage()?.getItem(DEVICE_KEY) ?? null;
}

export function setCompanionCircle(circleId: string): void {
  storage()?.setItem(DEVICE_KEY, circleId);
}

export function clearCompanionCircle(): void {
  storage()?.removeItem(DEVICE_KEY);
}

export function isCompanionDevice(): boolean {
  return Boolean(getCompanionCircle());
}
