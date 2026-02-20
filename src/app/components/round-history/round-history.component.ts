import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-round-history',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './round-history.component.html',
  styleUrls: ['./round-history.component.css']
})
export class RoundHistoryComponent {
  @Input() crashHistory: number[] = [];

  trackByIndex(index: number): number {
    return index;
  }
}