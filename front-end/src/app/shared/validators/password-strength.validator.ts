import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export interface PasswordStrengthErrors {
  minLength?: boolean;
  uppercase?: boolean;
  lowercase?: boolean;
  digit?: boolean;
  specialChar?: boolean;
}

/**
 * Validates password strength to match backend rules in user_service.py:
 * - Minimum 8 characters
 * - At least 1 uppercase letter [A-Z]
 * - At least 1 lowercase letter [a-z]
 * - At least 1 digit [0-9]
 * - At least 1 special character from: !@#$%^&*(),.?":{}|<>
 */
export function passwordStrengthValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: string = control.value ?? '';

    if (!value) {
      return null; // Let required validator handle empty
    }

    const errors: PasswordStrengthErrors = {};

    if (value.length < 8) {
      errors.minLength = true;
    }
    if (!/[A-Z]/.test(value)) {
      errors.uppercase = true;
    }
    if (!/[a-z]/.test(value)) {
      errors.lowercase = true;
    }
    if (!/[0-9]/.test(value)) {
      errors.digit = true;
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
      errors.specialChar = true;
    }

    return Object.keys(errors).length > 0 ? { passwordStrength: errors } : null;
  };
}