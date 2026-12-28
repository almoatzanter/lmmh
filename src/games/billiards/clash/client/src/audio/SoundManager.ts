import { playSound } from '@/lib/game-audio';

/** Billiards sound adapter: all effects obey the platform-wide sound toggle. */
export class SoundManager {
  cueStrike(_power: number): void { playSound('hit'); }
  ballCollision(_intensity = 1): void { playSound('hit'); }
  railCollision(): void { playSound('hit'); }
  pocket(): void { playSound('pocket'); }
  foul(): void { playSound('error'); }
  win(): void { playSound('win'); }
  lose(): void { playSound('lose'); }
  click(): void { playSound('key'); }
  updateSettings(_settings: unknown): void { /* Platform sound settings are authoritative. */ }
}
