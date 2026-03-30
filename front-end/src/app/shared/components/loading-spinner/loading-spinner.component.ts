import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spinner-wrapper" *ngIf="visible" role="status" aria-label="Loading">
      <div class="spinner"></div>
      <span class="sr-only">{{ message }}</span>
    </div>
  `,
  styles: [`
    .spinner-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 1rem;
    }
    .spinner {
      width: 2rem;
      height: 2rem;
      border: 3px solid #e9ecef;
      border-top-color: var(--primary-color, #007bff);
      border-radius: 50%;
      animation: spin 0.75s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `]
})
export class LoadingSpinnerComponent {
  @Input() visible = false;
  @Input() message = 'Loading...';
}