import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subject, Subscription } from 'rxjs';
import { SignalRService, ConnectionState } from './signalr.service';
import { GameApiService } from './game-api.service';
import {
  ERoundLifecycleState,
  IActiveRoundState,
  IGameBetStateTransactionData,
  RoundPhase,
} from '../models/game.models';

export interface GameState {
  phase: RoundPhase;
  multiplier: number;

  roundId: number | null;
  roundReferenceId: string | null;

  balance: number | null;

  betPlaced: boolean;
  betReferenceId: string | null;

  cashoutMultiplier: number | null;

  connectionState: ConnectionState;
  errorMessage: string | null;

  isPlacingBet: boolean;
  isCashingOut: boolean;
}

const INITIAL_STATE: GameState = {
  phase: 'idle',
  multiplier: 1.0,
  roundId: null,
  roundReferenceId: null,
  balance: null,
  betPlaced: false,
  betReferenceId: null,
  cashoutMultiplier: null,
  connectionState: 'disconnected',
  errorMessage: null,
  isPlacingBet: false,
  isCashingOut: false,
};

@Injectable({ providedIn: 'root' })
export class GameService implements OnDestroy {
  private subs = new Subscription();
  private state: GameState = { ...INITIAL_STATE };

  private initialized = false;

  readonly state$ = new BehaviorSubject<GameState>({ ...INITIAL_STATE });
  readonly crashEvent$ = new Subject<number>(); // emits crash multiplier

  constructor(
    private signalR: SignalRService,
    private gameApi: GameApiService
  ) {}

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    // Connection state
    this.subs.add(
      this.signalR.connectionState$.subscribe((cs) => {
        this.patchState({ connectionState: cs });
      })
    );

    // Round updates
    this.subs.add(
      this.signalR.roundUpdate$.subscribe((data) => this.handleRoundUpdate(data))
    );

    // Bet placed confirmation
    this.subs.add(
      this.signalR.creditResult$.subscribe((data) =>
        this.handleCreditResult(data)
      )
    );

    // Cashout confirmation
    this.subs.add(
      this.signalR.debitResult$.subscribe((data) =>
        this.handleDebitResult(data)
      )
    );

    await this.signalR.connect();
  }

  private handleRoundUpdate(data: IActiveRoundState): void {
    const action = data.gameState.currentAction;

    switch (action) {
      case ERoundLifecycleState.RoundCreated: {
        // New round: betting phase
        this.patchState({
          phase: 'betting',
          roundId: data.roundId,
          roundReferenceId: data.roundReferenceId,
          multiplier: 1.0,

          // reset per-round UI state
          betPlaced: false,
          betReferenceId: null,
          cashoutMultiplier: null,
          isPlacingBet: false,
          isCashingOut: false,
          errorMessage: null,
        });
        break;
      }

      case ERoundLifecycleState.RoundRunning: {
        // Round is running: multiplier updates
        this.patchState({
          phase: 'running',
          roundId: data.roundId,
          roundReferenceId: data.roundReferenceId,
          multiplier: data.gameState.multiplier,
        });
        break;
      }

      case ERoundLifecycleState.RoundFinished: {
        // Crash
        const crashMult = data.gameState.multiplier;
        this.crashEvent$.next(crashMult);

        this.patchState({
          phase: 'crashed',
          multiplier: crashMult,

          // if you didn't cash out, you lost; clear active bet
          betPlaced: false,
          betReferenceId: null,

          // stop any pending spinners
          isPlacingBet: false,
          isCashingOut: false,
        });
        break;
      }

      case ERoundLifecycleState.RoundRecovered: {
        const m = data.gameState.multiplier ?? 1.0;
        const inferredPhase: RoundPhase = m > 1.0 ? 'running' : 'betting';

        this.patchState({
          phase: inferredPhase,
          multiplier: m,
          roundId: data.roundId,
          roundReferenceId: data.roundReferenceId,
          errorMessage: null,
        });
        break;
      }

      default: {
        this.patchState({ phase: 'idle' });
      }
    }
  }

  private handleCreditResult(data: IGameBetStateTransactionData): void {
    if (data.success) {
      this.patchState({
        betPlaced: true,
        betReferenceId: data.betReferenceId,
        balance: data.balance,
        isPlacingBet: false,
        errorMessage: null,
      });
    } else {
      this.patchState({
        isPlacingBet: false,
        errorMessage: `Bet failed: error code ${data.errorCode}`,
      });
    }
  }

  private handleDebitResult(data: IGameBetStateTransactionData): void {
    if (data.success) {
      const cashoutMult =
        data.betState?.cashoutMultiplier ?? data.gameState?.multiplier ?? null;

      this.patchState({
        betPlaced: false,
        betReferenceId: null,
        cashoutMultiplier: cashoutMult,
        balance: data.balance,
        isCashingOut: false,
        errorMessage: null,
      });
    } else {
      this.patchState({
        isCashingOut: false,
        errorMessage: `Cashout failed: error code ${data.errorCode}`,
      });
    }
  }

  placeBet(): void {
    const s = this.state;

    // Guard: only during betting and only once
    if (!s.roundId || s.phase !== 'betting' || s.betPlaced || s.isPlacingBet) {
      return;
    }

    this.patchState({ isPlacingBet: true, errorMessage: null });

    this.gameApi
      .placeBet({
        gameRoundId: s.roundId,
        amount: 1.0,
        isFreeBet: false,
        sequence: 0,
        betIndex: 0,
        autoCashoutMultiplier: undefined,
      })
      .subscribe({
        next: (res) => {
          console.log('[API] placeBet response', res);
          // Confirmation comes via creditResult hub message
        },
        error: (err) => {
          console.error('[API] placeBet error', err);
          this.patchState({
            isPlacingBet: false,
            errorMessage: 'Failed to place bet. Please try again.',
          });
        },
      });
  }

  cashout(): void {
    const s = this.state;

    // Guard: only during running, when bet exists
    if (
      !s.betReferenceId ||
      s.phase !== 'running' ||
      !s.betPlaced ||
      s.isCashingOut
    ) {
      return;
    }

    this.patchState({ isCashingOut: true, errorMessage: null });

    this.gameApi
      .cashoutBet({
        betReferenceId: s.betReferenceId,
        partialCashout: false,
        sequence: 1,
      })
      .subscribe({
        next: (res) => {
          console.log('[API] cashout response', res);
          // Confirmation comes via debitResult hub message
        },
        error: (err) => {
          console.error('[API] cashout error', err);
          this.patchState({
            isCashingOut: false,
            errorMessage: 'Failed to cashout. Please try again.',
          });
        },
      });
  }

  async reconnect(): Promise<void> {
    this.patchState({ errorMessage: null });
    try {
      await this.signalR.connect();
    } catch (err) {
      this.patchState({ errorMessage: 'Reconnection failed. Retrying...' });
    }
  }

  private patchState(partial: Partial<GameState>): void {
    this.state = { ...this.state, ...partial };
    this.state$.next({ ...this.state });
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.signalR.disconnect();
  }
}