import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Subject } from 'rxjs';
import {
  IActiveRoundState,
  IGameBetStateTransactionData,
} from '../models/game.models';

export type ConnectionState =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

const SESSION_TOKEN =
  '9c2123c5153242328ca14c83662521ded8b6c8f293184f1dad687da9ccd25bd8';

const HUB_BASE_URL = 'https://rlgl-dev.bluecroco.com/hubs/1.0/';
const HUB_NAME = 'transactions';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private connection: signalR.HubConnection | null = null;
  private connectingPromise: Promise<void> | null = null;

  readonly connectionState$ = new BehaviorSubject<ConnectionState>('disconnected');

  readonly roundUpdate$ = new Subject<IActiveRoundState>();
  readonly creditResult$ = new Subject<IGameBetStateTransactionData>();
  readonly debitResult$ = new Subject<IGameBetStateTransactionData>();

  async connect(): Promise<void> {
    if (this.connectingPromise) return this.connectingPromise;

    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      this.connectionState$.next('connected');
      return;
    }

    if (!this.connection) {
      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(`${HUB_BASE_URL}${HUB_NAME}`, {
          accessTokenFactory: () => SESSION_TOKEN,
          transport:
            signalR.HttpTransportType.WebSockets |
            signalR.HttpTransportType.ServerSentEvents |
            signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000])
        .build();

      this.registerHandlers(this.connection);
      this.registerConnectionLifecycle(this.connection);
    }

    this.connectionState$.next('connecting');

    this.connectingPromise = this.connection
      .start()
      .then(() => {
        this.connectionState$.next('connected');
      })
      .catch((err) => {
        this.connectionState$.next('disconnected');
        throw err;
      })
      .finally(() => {
        this.connectingPromise = null;
      });

    return this.connectingPromise;
  }

  disconnect(): void {
    if (!this.connection) return;
    this.connection.stop().catch(() => { });
    this.connectionState$.next('disconnected');
  }

  private registerConnectionLifecycle(conn: signalR.HubConnection) {
    conn.onreconnecting(() => {
      this.connectionState$.next('reconnecting');
    });

    conn.onreconnected(() => {
      this.connectionState$.next('connected');
    });

    conn.onclose(() => {
      this.connectionState$.next('disconnected');
    });
  }

  private registerHandlers(conn: signalR.HubConnection) {
    conn.on('roundUpdate', (payload: IActiveRoundState) => {
      this.roundUpdate$.next(payload);
    });

    conn.on('creditResult', (payload: IGameBetStateTransactionData) => {
      this.creditResult$.next(payload);
    });

    conn.on('debitResult', (payload: IGameBetStateTransactionData) => {
      this.debitResult$.next(payload);
    });
  }
}