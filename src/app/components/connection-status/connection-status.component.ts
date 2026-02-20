import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConnectionState } from '../../services/signalr.service';

@Component({
  selector: 'app-connection-status',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connection-status.component.html',
  styleUrls: ['./connection-status.component.css']
})
export class ConnectionStatusComponent {
  @Input() connectionState: ConnectionState = 'disconnected';
  @Output() reconnect = new EventEmitter<void>();

  get isLoading(): boolean {
    return this.connectionState === 'connecting' ||
           this.connectionState === 'reconnecting';
  }

  getIcon(): string {
    switch (this.connectionState) {
      case 'connecting': return '⟳';
      case 'reconnecting': return '⚡';
      case 'disconnected': return '✕';
      default: return '●';
    }
  }

  getStatusText(): string {
    switch (this.connectionState) {
      case 'connecting': return 'CONNECTING TO SERVER...';
      case 'reconnecting': return 'CONNECTION LOST — RECONNECTING...';
      case 'disconnected': return 'DISCONNECTED FROM SERVER';
      default: return '';
    }
  }
}