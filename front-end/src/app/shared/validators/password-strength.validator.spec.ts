import { FormControl } from '@angular/forms';
import { passwordStrengthValidator } from './password-strength.validator';

describe('passwordStrengthValidator', () => {
  let validator: ReturnType<typeof passwordStrengthValidator>;

  beforeEach(() => {
    validator = passwordStrengthValidator();
  });

  function validate(value: string) {
    const control = new FormControl(value);
    return validator(control);
  }

  it('should return null for a valid password', () => {
    expect(validate('ValidPass1!')).toBeNull();
  });

  it('should return null for empty value (defers to required validator)', () => {
    expect(validate('')).toBeNull();
  });

  it('should return minLength error when password is shorter than 8 chars', () => {
    const result = validate('Ab1!');
    expect(result?.['passwordStrength']?.minLength).toBeTrue();
  });

  it('should return uppercase error when no uppercase letter present', () => {
    const result = validate('validpass1!');
    expect(result?.['passwordStrength']?.uppercase).toBeTrue();
  });

  it('should return lowercase error when no lowercase letter present', () => {
    const result = validate('VALIDPASS1!');
    expect(result?.['passwordStrength']?.lowercase).toBeTrue();
  });

  it('should return digit error when no digit present', () => {
    const result = validate('ValidPass!');
    expect(result?.['passwordStrength']?.digit).toBeTrue();
  });

  it('should return specialChar error when no special character present', () => {
    const result = validate('ValidPass1');
    expect(result?.['passwordStrength']?.specialChar).toBeTrue();
  });

  it('should return multiple errors simultaneously', () => {
    const result = validate('short');
    const errors = result?.['passwordStrength'];
    expect(errors?.minLength).toBeTrue();
    expect(errors?.uppercase).toBeTrue();
    expect(errors?.digit).toBeTrue();
    expect(errors?.specialChar).toBeTrue();
  });

  it('should accept all valid special characters', () => {
    const specialChars = '!@#$%^&*(),.?":{}|<>';
    for (const char of specialChars) {
      expect(validate(`ValidPass1${char}`)).toBeNull();
    }
  });

  it('should not return errors for a password meeting all requirements', () => {
    const validPasswords = [
      'TestPass1!',
      'MySecure@2024',
      'Hello#World9',
      'Angular$Dev1'
    ];
    validPasswords.forEach(pw => {
      expect(validate(pw)).toBeNull();
    });
  });
});