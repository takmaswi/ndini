"use client";

import { useState } from "react";
import { Delete, X } from "lucide-react";
import { checkPin } from "@/lib/companion/pin";
import { setCompanionLocked } from "@/lib/companion/device";
import { BigButton } from "./parts";
import { t } from "@/i18n";

/** Leaving the Companion needs the Circle PIN. */
export function LeaveDialog({ circleId, pinHash, onCancel }: { circleId: string; pinHash: string | null; onCancel: () => void }) {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);

  function leave() {
    setCompanionLocked(false);
    // A full page load leaves the static offline shell and fetches the signed in workspace.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/c/${circleId}/dashboard`;
  }

  async function submit(value: string) {
    if (await checkPin(circleId, value, pinHash)) leave();
    else {
      setWrong(true);
      setPin("");
    }
  }

  function press(digit: string) {
    setWrong(false);
    const next = (pin + digit).slice(0, 6);
    setPin(next);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/95 p-4" role="dialog" aria-modal="true" aria-label={t("companion.leaveTitle")}>
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border-[3px] border-line bg-surface p-6">
        <h2 className="text-center">{t("companion.leaveTitle")}</h2>
        {!pinHash ? (
          <>
            <p className="text-center text-[0.8em]">{t("companion.pinNotSet")}</p>
            <div className="flex gap-3">
              <BigButton icon={X} onClick={onCancel}>
                {t("app.cancel")}
              </BigButton>
              <BigButton tone="key" onClick={leave} data-testid="leave-confirm">
                {t("companion.leave")}
              </BigButton>
            </div>
          </>
        ) : (
          <>
            <p className="font-mono text-[1.4em] tracking-[0.5em]" aria-live="polite" data-testid="pin-dots">
              {pin.replace(/./g, "*") || " "}
            </p>
            {wrong ? (
              <p role="alert" className="text-center text-[0.8em] font-bold">
                {t("companion.pinWrong")}
              </p>
            ) : null}
            <div className="grid grid-cols-3 gap-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <BigButton key={d} onClick={() => press(d)} aria-label={d}>
                  {d}
                </BigButton>
              ))}
              <BigButton onClick={() => setPin(pin.slice(0, -1))} icon={Delete} aria-label={t("companion.pinClear")}>
                <span className="sr-only">{t("companion.pinClear")}</span>
              </BigButton>
              <BigButton onClick={() => press("0")} aria-label="0">
                0
              </BigButton>
              <BigButton tone="key" onClick={() => void submit(pin)} disabled={pin.length < 4} data-testid="pin-submit">
                {t("app.done")}
              </BigButton>
            </div>
            <BigButton icon={X} onClick={onCancel}>
              {t("app.cancel")}
            </BigButton>
          </>
        )}
      </div>
    </div>
  );
}
