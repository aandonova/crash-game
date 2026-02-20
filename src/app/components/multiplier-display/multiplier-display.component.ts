import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RoundPhase } from '../../models/game.models';

@Component({
  selector: 'app-multiplier-display',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './multiplier-display.component.html',
  styleUrls: ['./multiplier-display.component.css']
})
export class MultiplierDisplayComponent implements OnChanges {
  @Input() multiplier = 1.0;
  @Input() phase: RoundPhase = 'idle';
  @Input() cashoutMultiplier: number | null = null;

  displayMultiplier = '1.00';
  didJustCrash = false;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['multiplier']) {
      this.displayMultiplier = this.multiplier.toFixed(2);
    }

    if (changes['phase'] && this.phase === 'crashed') {
      this.didJustCrash = true;
      setTimeout(() => {
        this.didJustCrash = false;
        this.cdr.markForCheck();
      }, 700);
    }
  }

  getMultiplierColor(): string {
    switch (this.phase) {
      case 'betting':
        return 'var(--accent-yellow)';
      case 'crashed':
        return 'var(--accent-red)';
      case 'running':
        if (this.multiplier < 2) return 'var(--accent-green)';
        if (this.multiplier < 5) return 'var(--accent-yellow)';
        return '#ff9500';
      default:
        return 'var(--text-secondary)';
    }
  }
}