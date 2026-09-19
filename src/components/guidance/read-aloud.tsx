"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui";
import { speak, stopSpeaking } from "@/lib/speech";
import { t } from "@/i18n";

export function ReadAloud({ text }: { text: string }) {
  const [reading, setReading] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  return (
    <div>
      <Button
        variant="secondary"
        icon={reading ? Square : Volume2}
        onClick={() => {
          if (reading) {
            stopSpeaking();
            setReading(false);
          } else {
            setReading(true);
            speak(text, { onEnd: () => setReading(false) });
          }
        }}
      >
        {reading ? t("app.stopReading") : t("app.readAloud")}
      </Button>
    </div>
  );
}
