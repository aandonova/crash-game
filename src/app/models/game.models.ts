export enum ERoundLifecycleState {
  RoundCreated = 200,
  RoundRunning = 210,
  RoundFinished = 220,
  RoundRecovered = 230,
}

export interface IGameState {
  currentAction: ERoundLifecycleState;
  startTime: number;
  multiplier: number;
}

export interface IActiveRoundState {
  roundReferenceId: string;
  roundId: number;
  gameState: IGameState;
}

export interface IBetState {
  betStatus: number;
  cashoutMultiplier?: number;
}

export interface IGameBetState {
  success: boolean;
  errorCode: number | null;
  betReferenceId: string;
  roundReferenceId: string;
  gameState: IGameState;
  betState: IBetState;
  sequence?: number;
  gameRoundId?: number;
}

export interface IGameBetStateTransactionData extends IGameBetState {
  balance: number;
}

export interface IPlaceBetRequest {
  gameRoundId: number;
  amount: number;
  isFreeBet: boolean;
  sequence: number;
  betIndex: number;
  autoCashoutMultiplier?: number;
}

export interface ICashoutRequest {
  betReferenceId: string;
  partialCashout: boolean;
  sequence: number;
}

export type RoundPhase = 'idle' | 'betting' | 'running' | 'crashed';

export function phaseFromLifecycle(action: ERoundLifecycleState): RoundPhase {
  switch (action) {
    case ERoundLifecycleState.RoundCreated:
    case ERoundLifecycleState.RoundRecovered:
      return 'betting';
    case ERoundLifecycleState.RoundRunning:
      return 'running';
    case ERoundLifecycleState.RoundFinished:
      return 'crashed';
    default:
      return 'idle';
  }
}