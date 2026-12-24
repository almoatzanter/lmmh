// Synthesized locally: no downloads, network calls or browser APIs during SSR.
export type SoundEffect = "start" | "key" | "guess" | "error" | "dice" | "move" | "capture" | "finish" | "buy" | "hit" | "pocket" | "fire" | "explosion" | "win" | "lose";
type Tone = readonly [frequency: number, duration: number, delay?: number];
const tones: Record<SoundEffect, readonly Tone[]> = {
  start: [[440, .09], [660, .13, .1]],
  key: [[520, .025]],
  guess: [[500, .06], [650, .09, .07]],
  error: [[180, .1], [140, .12, .12]],
  dice: [[260, .035], [340, .035, .05], [220, .035, .1], [420, .07, .16]],
  move: [[400, .05], [540, .06, .06]],
  capture: [[180, .07], [260, .08, .07], [390, .1, .14]],
  finish: [[620, .08], [780, .1, .09], [980, .18, .2]],
  buy: [[700, .06], [900, .1, .07]],
  hit: [[230, .035]],
  pocket: [[450, .06], [280, .09, .07]],
  fire: [[110, .14]],
  explosion: [[65, .25], [95, .16, .03]],
  win: [[523, .14], [659, .14, .16], [784, .14, .32], [1047, .3, .48]],
  lose: [[330, .14], [262, .14, .16], [196, .25, .32]],
};
const preferenceKey = "lamma-sound";
export class GameAudio {
  enabled = false;
  private context: AudioContext | null = null;
  private voices = new Set<OscillatorNode>();
  private lastPlayed = new Map<SoundEffect, number>();
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  initialize() {
    try { this.enabled = window.localStorage.getItem(preferenceKey) === "on"; } catch { /* Storage can be unavailable. */ }
    this.listeners.forEach((listener) => listener());
  }
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    try { window.localStorage.setItem(preferenceKey, enabled ? "on" : "off"); } catch { /* Sound still works for this visit. */ }
    if (enabled) this.unlock();
    else this.stop();
    this.listeners.forEach((listener) => listener());
  }
  unlock = () => {
    if (!this.enabled || typeof window === "undefined") return;
    try {
      const Constructor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) return;
      this.context ??= new Constructor();
      if (this.context.state === "suspended") void this.context.resume().catch(() => {});
    } catch { /* Unsupported audio must never interrupt gameplay. */ }
  };
  stop = () => {
    for (const voice of this.voices) {
      try { voice.stop(); } catch { /* Already ended. */ }
      voice.disconnect();
    }
    this.voices.clear();
    this.lastPlayed.clear();
  };
  play(effect: SoundEffect) {
    if (!this.enabled || typeof document === "undefined" || document.hidden) return;
    this.unlock();
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return; // Never queue stale sounds after a blocked autoplay.
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(effect) ?? -Infinity) < (effect === "hit" ? .1 : .035)) return;
    this.lastPlayed.set(effect, now);
    try {
      for (const [frequency, duration, delay = 0] of tones[effect]) {
        if (this.voices.size >= 24) break;
        const voice = ctx.createOscillator(), gain = ctx.createGain();
        const start = now + delay;
        voice.type = effect === "explosion" || effect === "fire" ? "sawtooth" : "sine";
        voice.frequency.setValueAtTime(frequency, start);
        voice.frequency.exponentialRampToValueAtTime(Math.max(35, frequency * .7), start + duration);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(effect === "key" ? .025 : .065, start + .005);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        voice.connect(gain);
        gain.connect(ctx.destination);
        this.voices.add(voice);
        voice.onended = () => { this.voices.delete(voice); voice.disconnect(); gain.disconnect(); };
        voice.start(start);
        voice.stop(start + duration + .01);
      }
    } catch { /* Audio failure is non-fatal. */ }
  }
}
export const gameAudio = new GameAudio();
export const playSound = (effect: SoundEffect) => gameAudio.play(effect);
