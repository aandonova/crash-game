import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RoundPhase } from '../../models/game.models';

@Component({
  selector: 'app-bet-controls',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bet-controls.component.html',
  styleUrls: ['./bet-controls.component.css'],
})
export class BetControlsComponent {
  @Input() phase: RoundPhase = 'idle';

  @Input() currentMultiplier = 1;
  @Input() betAmount = 1;

  @Input() betPlaced = false;
  @Input() isPlacingBet = false;
  @Input() isCashingOut = false;
  @Input() cashoutMultiplier: number | null = null;

  @Output() placeBet = new EventEmitter<number>();
  @Output() cashout = new EventEmitter<void>();
  @Output() amountChange = new EventEmitter<number>();

  get canPlaceBet(): boolean {
    return this.phase === 'betting' && !this.betPlaced && !this.isPlacingBet;
  }

  get canCashout(): boolean {
    return this.phase === 'running' && this.betPlaced && !this.isCashingOut && this.cashoutMultiplier == null;
  }

  get isWaiting(): boolean {
    return !this.canPlaceBet && !this.canCashout && !this.isPlacingBet && !this.isCashingOut;
  }

  get isButtonDisabled(): boolean {
    if (this.isPlacingBet || this.isCashingOut) return true;
    if (this.canPlaceBet) return false;
    if (this.canCashout) return false;
    return true;
  }

  onAmountChange(v: number) {
    const safe = Number.isFinite(v) && v > 0 ? v : 1;
    this.amountChange.emit(safe);
  }

  onMainAction() {
    if (this.canPlaceBet) this.placeBet.emit(this.betAmount);
    else if (this.canCashout) this.cashout.emit();
  }
}