/** Web Audio API scanner beep feedback (no external audio files required). */

import { useAuthStore } from "@/stores/authStore";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, durationMs: number, delayMs = 0, type: OscillatorType = "sine") {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.14, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationMs / 1000);
}

export function playScanBeep(kind: "ok" | "dup" | "undo" | "error") {
  if (!useAuthStore.getState().soundEnabled) return;
  if (kind === "ok") {
    tone(1180, 110, 0, "sine");
  } else if (kind === "undo") {
    tone(880, 90, 0, "triangle");
    tone(620, 120, 100, "triangle");
  } else if (kind === "dup") {
    tone(520, 110, 0, "square");
    tone(520, 110, 140, "square");
  } else {
    tone(300, 240, 0, "sawtooth");
  }
}
