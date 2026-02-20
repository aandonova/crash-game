import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';

import { GameService, GameState } from './services/game.service';
import { MultiplierDisplayComponent } from './components/multiplier-display/multiplier-display.component';
import { BetControlsComponent } from './components/bet-controls/bet-controls.component';
import { ConnectionStatusComponent } from './components/connection-status/connection-status.component';
import { RoundHistoryComponent } from './components/round-history/round-history.component';

@Component({
  selector: 'app-root',
  standalone: true,
  styleUrls: ['./app.component.css'],
  imports: [
    CommonModule,
    MultiplierDisplayComponent,
    BetControlsComponent,
    ConnectionStatusComponent,
    RoundHistoryComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="game-container">
      <div class="scanline-overlay"></div>

      <header class="game-header">
        <div class="logo">
          <span class="logo-crash">CRASH</span>
          <span class="logo-game">GAME</span>
        </div>

        <div class="balance-display" *ngIf="state">
          <span class="balance-label">BALANCE</span>
          <span class="balance-amount">
            {{ state.balance !== null ? (state.balance | number:'1.2-2') : '—' }}
          </span>
          <span class="balance-currency">USD</span>
        </div>
      </header>

      <app-connection-status
        *ngIf="state"
        [connectionState]="state.connectionState"
        (reconnect)="onReconnect()">
      </app-connection-status>

      <main class="game-main" *ngIf="state">
        <app-multiplier-display
          [multiplier]="state.multiplier"
          [phase]="state.phase"
          [cashoutMultiplier]="state.cashoutMultiplier">
        </app-multiplier-display>

        <div class="round-status" [class]="'status-' + state.phase">
          <span class="status-dot"></span>
          <span class="status-text">{{ getStatusText() }}</span>
        </div>

        <div class="error-message" *ngIf="state.errorMessage">
          <span class="error-icon">⚠</span>
          {{ state.errorMessage }}
        </div>

        <app-bet-controls
          [phase]="state.phase"
          [betPlaced]="state.betPlaced"
          [isPlacingBet]="state.isPlacingBet"
          [isCashingOut]="state.isCashingOut"
          [cashoutMultiplier]="state.cashoutMultiplier"
          [currentMultiplier]="state.multiplier"
          [betAmount]="betAmount"
          (amountChange)="betAmount = $event"
          (placeBet)="onPlaceBet($event)"
          (cashout)="onCashout()">
        </app-bet-controls>

        <app-round-history [crashHistory]="crashHistory"></app-round-history>
      </main>
    </div>
  `,


})
export class AppComponent implements OnInit, OnDestroy {
  state: GameState | null = null;
  crashHistory: number[] = [];
  betAmount = 1;

  private subs = new Subscription();

  constructor(
    private gameService: GameService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.subs.add(
      this.gameService.state$.subscribe(state => {
        this.state = state;
        this.cdr.markForCheck();
      })
    );

    this.subs.add(
      this.gameService.crashEvent$.subscribe((mult: number) => {
        this.crashHistory = [mult, ...this.crashHistory].slice(0, 20);
        this.cdr.markForCheck();
      })
    );

    this.gameService.initialize().catch((err: unknown) => {
      console.error('Failed to initialize game', err);
    });
  }

  getStatusText(): string {
    if (!this.state) return 'CONNECTING...';
    switch (this.state.phase) {
      case 'idle': return 'WAITING FOR ROUND';
      case 'betting': return 'PLACE YOUR BETS';
      case 'running': return 'FLYING — CASH OUT!';
      case 'crashed': return `CRASHED @ ${this.state.multiplier.toFixed(2)}x`;
      default: return '...';
    }
  }


  onPlaceBet(amount: number): void {
    this.betAmount = amount;

    this.gameService.placeBet();
  }


  onCashout(): void {
    this.gameService.cashout();
  }

  onReconnect(): void {
    this.gameService.reconnect();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}