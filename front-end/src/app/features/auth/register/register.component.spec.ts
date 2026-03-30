import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Component } from '@angular/core';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';

@Component({ standalone: true, template: '' })
class StubLoginComponent {}

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let errorHandlerSpy: jasmine.SpyObj<ErrorHandlerService>;
  let router: Router;

  const validFormValues = {
    name: 'Alice Smith',
    email: 'alice@example.com',
    password: 'ValidPass1!'
  };

  const mockSuccessResponse = {
    success: true,
    message: 'Cadastro realizado com sucesso! Verifique seu email para ativar sua conta.'
  };

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);
    errorHandlerSpy = jasmine.createSpyObj('ErrorHandlerService', ['handleHttpError']);

    await TestBed.configureTestingModule({
      imports: [
        RegisterComponent,
        RouterTestingModule.withRoutes([
          { path: 'login', component: StubLoginComponent }
        ])
      ],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: ErrorHandlerService, useValue: errorHandlerSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ─── Form Initialization ──────────────────────────────────────────────────

  it('should initialize with empty form fields', () => {
    expect(component.registerForm.get('name')?.value).toBe('');
    expect(component.registerForm.get('email')?.value).toBe('');
    expect(component.registerForm.get('password')?.value).toBe('');
  });

  it('should be invalid initially', () => {
    expect(component.registerForm.invalid).toBeTrue();
  });

  // ─── Name Validation ──────────────────────────────────────────────────────

  it('should show name required error when touched and empty', () => {
    component.nameControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#name-error')?.textContent).toContain('required');
  });

  it('should show minlength error for name shorter than 2 chars', () => {
    component.registerForm.get('name')?.setValue('A');
    component.nameControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#name-error')?.textContent).toContain('at least 2');
  });

  // ─── Email Validation ─────────────────────────────────────────────────────

  it('should show email required error when touched and empty', () => {
    component.emailControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#email-error')?.textContent).toContain('required');
  });

  it('should show invalid email error for bad format', () => {
    component.registerForm.get('email')?.setValue('not-an-email');
    component.emailControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#email-error')?.textContent).toContain('valid email');
  });

  // ─── Password Validation ──────────────────────────────────────────────────

  it('should show password strength errors when touched', () => {
    component.registerForm.get('password')?.setValue('weak');
    component.passwordControl?.markAsTouched();
    fixture.detectChanges();
    expect(component.passwordErrors.length).toBeGreaterThan(0);
  });

  it('should return empty passwordErrors for a valid password', () => {
    component.registerForm.get('password')?.setValue('ValidPass1!');
    expect(component.passwordErrors).toEqual([]);
  });

  it('should list all failing password rules', () => {
    component.registerForm.get('password')?.setValue('short');
    const errors = component.passwordErrors;
    expect(errors).toContain('At least 8 characters');
    expect(errors).toContain('At least 1 uppercase letter');
    expect(errors).toContain('At least 1 number');
    expect(errors).toContain('At least 1 special character (!@#$%^&*(),.?":{}|<>)');
  });

  // ─── Submit — Success ─────────────────────────────────────────────────────

  it('should call authService.register with form values on submit', () => {
    authServiceSpy.register.and.returnValue(of(mockSuccessResponse));
    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    expect(authServiceSpy.register).toHaveBeenCalledWith(validFormValues);
  });

  it('should show success message on successful registration', fakeAsync(() => {
    authServiceSpy.register.and.returnValue(of(mockSuccessResponse));
    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    tick();
    fixture.detectChanges();
    expect(component.successMessage).toBe(mockSuccessResponse.message);
    expect(component.errorMessage).toBe('');
    flush(); // drain the 4000ms setTimeout
  }));

  it('should navigate to /login after 4 seconds on success', fakeAsync(() => {
    authServiceSpy.register.and.returnValue(of(mockSuccessResponse));
    const navigateSpy = spyOn(router, 'navigate');
    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    tick(4000);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  }));

  it('should reset form on success', fakeAsync(() => {
    authServiceSpy.register.and.returnValue(of(mockSuccessResponse));
    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    tick();
    expect(component.registerForm.get('name')?.value).toBeNull();
    flush(); // drain the 4000ms setTimeout
  }));

  // ─── Submit — Failure ─────────────────────────────────────────────────────

  it('should display error message on 400 response', fakeAsync(() => {
    const httpError = new HttpErrorResponse({
      error: { success: false, message: 'Este email já está cadastrado.' },
      status: 400
    });
    authServiceSpy.register.and.returnValue(throwError(() => httpError));
    errorHandlerSpy.handleHttpError.and.returnValue('Este email já está cadastrado.');

    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    tick();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('Este email já está cadastrado.');
    expect(component.isLoading).toBeFalse();
  }));

  it('should NOT call authService.register when form is invalid', () => {
    component.onSubmit();
    expect(authServiceSpy.register).not.toHaveBeenCalled();
  });

  it('should mark all fields as touched when submitting invalid form', () => {
    component.onSubmit();
    expect(component.nameControl?.touched).toBeTrue();
    expect(component.emailControl?.touched).toBeTrue();
    expect(component.passwordControl?.touched).toBeTrue();
  });

  it('should set isLoading to false after error', fakeAsync(() => {
    const httpError = new HttpErrorResponse({ error: {}, status: 400 });
    authServiceSpy.register.and.returnValue(throwError(() => httpError));
    errorHandlerSpy.handleHttpError.and.returnValue('Error');
    component.registerForm.setValue(validFormValues);
    component.onSubmit();
    tick();
    expect(component.isLoading).toBeFalse();
  }));
});