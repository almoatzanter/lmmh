import type { MatchState, ShotRequest } from '../../../shared/src';
import { PHYSICS } from '../../../shared/src';
import { LocalMatchEngine } from './LocalMatchEngine';
import type { GameSession } from './GameSession';

/** Two people take turns on the same device. No server or network connection is used. */
export class LocalTwoPlayerSession implements GameSession {
  readonly mode = 'local' as const;
  readonly myPlayerId: string;
  private engine: LocalMatchEngine;
  private readonly playerOneName: string;
  private readonly playerTwoName: string;
  private stateListeners: ((state: MatchState) => void)[] = [];
  private tickListeners: ((state: MatchState) => void)[] = [];
  private simulating = false;

  constructor(playerOneName: string, playerTwoName: string) {
    this.playerOneName = playerOneName;
    this.playerTwoName = playerTwoName;
    this.engine = new LocalMatchEngine({
      humanName: playerOneName,
      computerName: playerTwoName,
    });
    this.myPlayerId = this.engine.humanId;
  }

  getState(): MatchState {
    return this.engine.state;
  }

  /** Either local player can take the current turn; the engine owns turn order. */
  isMyTurn(): boolean {
    return !this.simulating && this.engine.state.phase !== 'game_over';
  }

  isShotInProgress(): boolean {
    return this.simulating;
  }

  submitShot(shot: ShotRequest): void {
    if (!this.isMyTurn()) return;
    this.simulating = true;
    this.engine.beginShot(shot);
    this.simulatePhysics(() => {
      this.engine.resolveShot();
      this.simulating = false;
      this.emitState();
    });
  }

  private simulatePhysics(onComplete: () => void): void {
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const stopped = this.engine.advance(dt || PHYSICS.FIXED_DT);
      this.tickListeners.forEach((callback) => callback(this.engine.state));
      if (stopped) onComplete();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  onStateChange(callback: (state: MatchState) => void): void {
    this.stateListeners.push(callback);
  }

  onTick(callback: (state: MatchState) => void): void {
    this.tickListeners.push(callback);
  }

  requestRematch(): void {
    this.simulating = false;
    this.engine = new LocalMatchEngine({
      humanName: this.playerOneName,
      computerName: this.playerTwoName,
    });
    this.emitState();
  }

  onRematchStarted(callback: (state: MatchState) => void): void {
    this.stateListeners.push(callback);
  }

  private emitState(): void {
    this.stateListeners.forEach((callback) => callback(this.engine.state));
  }

  leave(): void {
    this.stateListeners = [];
    this.tickListeners = [];
  }
}
