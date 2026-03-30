import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

type ActivationState = 'loading' | 'success' | 'error';

@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activate.component.html',
  styleUrls: ['./activate.component.css']
})
export class ActivateComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly cdr = inject(ChangeDetectorRef);

  state: ActivationState = 'loading';
  message = '';

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token');

    if (!token) {
      this.state = 'error';
      this.message = 'No activation token provided.';
      this.cdr.markForCheck();
      return;
    }

    this.authService.activateAccount(token).subscribe({
      next: response => {
        this.state = response.success ? 'success' : 'error';
        this.message = response.message;
        this.cdr.markForCheck();
      },
      error: err => {
        this.state = 'error';
        this.message = this.errorHandler.handleHttpError(err);
        this.cdr.markForCheck();
      }
    });
  }
}