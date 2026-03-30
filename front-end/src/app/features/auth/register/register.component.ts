import {
  Component,
  OnInit,
  inject
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { passwordStrengthValidator } from '../../../shared/validators/password-strength.validator';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LoadingSpinnerComponent],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly errorHandler = inject(ErrorHandlerService);

  registerForm!: FormGroup;
  errorMessage = '';
  successMessage = '';
  isLoading = false;

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, passwordStrengthValidator()]]
    });
  }

  get nameControl() { return this.registerForm.get('name'); }
  get emailControl() { return this.registerForm.get('email'); }
  get passwordControl() { return this.registerForm.get('password'); }

  get passwordErrors(): string[] {
    const errors = this.passwordControl?.errors?.['passwordStrength'];
    if (!errors) return [];
    const messages: string[] = [];
    if (errors.minLength) messages.push('At least 8 characters');
    if (errors.uppercase) messages.push('At least 1 uppercase letter');
    if (errors.lowercase) messages.push('At least 1 lowercase letter');
    if (errors.digit) messages.push('At least 1 number');
    if (errors.specialChar) messages.push('At least 1 special character (!@#$%^&*(),.?":{}|<>)');
    return messages;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.register(this.registerForm.value).subscribe({
      next: response => {
        this.isLoading = false;
        if (response.success) {
          this.successMessage = response.message;
          this.registerForm.reset();
          setTimeout(() => this.router.navigate(['/login']), 4000);
        } else {
          this.errorMessage = response.message;
        }
      },
      error: err => {
        this.isLoading = false;
        this.errorMessage = this.errorHandler.handleHttpError(err);
      }
    });
  }
}