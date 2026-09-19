"use client";

// Text to speech with the browser. Recorded family audio always takes priority;
// callers pass an audio URL when one exists and this falls back to speech.

export type SpeakOptions = { rate?: number; voiceName?: string | null; onEnd?: () => void };

let currentAudio: HTMLAudioElement | null = null;

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
}

function pickVoice(name?: string | null): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  if (name) {
    const match = voices.find((v) => v.name === name);
    if (match) return match;
  }
  return voices.find((v) => v.default) ?? voices[0];
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
}

export function speak(text: string, options: SpeakOptions = {}): void {
  stopSpeaking();
  if (!speechSupported() || !text.trim()) {
    options.onEnd?.();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en";
  utterance.rate = options.rate ?? 0.8;
  const voice = pickVoice(options.voiceName);
  if (voice) utterance.voice = voice;
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();
  window.speechSynthesis.speak(utterance);
}

/** Play a recorded clip if there is one, otherwise read the text aloud. */
export function playOrSpeak(audioUrl: string | null | undefined, text: string, options: SpeakOptions = {}): void {
  stopSpeaking();
  if (audioUrl) {
    const audio = new Audio(audioUrl);
    currentAudio = audio;
    audio.onended = () => {
      currentAudio = null;
      options.onEnd?.();
    };
    audio.play().catch(() => speak(text, options));
    return;
  }
  speak(text, options);
}
