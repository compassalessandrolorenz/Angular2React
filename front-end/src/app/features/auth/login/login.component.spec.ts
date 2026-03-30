import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Component } from '@angular/core';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';

@Component({ standalone: true, template: '' })
class StubDashboardComponent {}

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let errorHandlerSpy: jasmine.SpyObj<ErrorHandlerService>;
  let router: Router;

  const mockLoginSuccess = {
    success: true,
    message: 'Autenticação bem-sucedida.',
    user: { id: 'uuid-1', name: 'Alice', email: 'alice@example.com' }
  };

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['login']);
    errorHandlerSpy = jasmine.createSpyObj('ErrorHandlerService', ['handleHttpError']);

    await TestBed.configureTestingModule({
      imports: [
        LoginComponent,
        RouterTestingModule.withRoutes([
          { path: 'dashboard', component: StubDashboardComponent }
        ])
      ],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: ErrorHandlerService, useValue: errorHandlerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } }
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ─── Form Initialization ──────────────────────────────────────────────────

  it('should initialize with empty form fields', () => {
    expect(component.loginForm.get('email')?.value).toBe('');
    expect(component.loginForm.get('password')?.value).toBe('');
  });

  it('should be invalid initially', () => {
    expect(component.loginForm.invalid).toBeTrue();
  });

  // ─── Form Validation ──────────────────────────────────────────────────────

  it('should show email required error when touched and empty', () => {
    component.emailControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#email-error')?.textContent).toContain('Email is required');
  });

  it('should show invalid email error for bad format', () => {
    component.loginForm.get('email')?.setValue('not-an-email');
    component.emailControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#email-error')?.textContent).toContain('valid email');
  });

  it('should show password required error when touched and empty', () => {
    component.passwordControl?.markAsTouched();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#password-error')?.textContent).toContain('required');
  });

  it('should be valid with correct email and password', () => {
    component.loginForm.setValue({ email: 'test@example.com', password: 'Pass1!' });
    expect(component.loginForm.valid).toBeTrue();
  });

  // ─── Submit — Success ─────────────────────────────────────────────────────

  it('should call authService.login with form values on submit', () => {
    authServiceSpy.login.and.returnValue(of(mockLoginSuccess));
    component.loginForm.setValue({ email: 'test@example.com', password: 'Pass1!' });

    component.onSubmit();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'Pass1!'
    });
  });

  it('should navigate to /dashboard on successful login', fakeAsync(() => {
    authServiceSpy.login.and.returnValue(of(mockLoginSuccess));
    const navigateSpy = spyOn(router, 'navigateByUrl');
    component.loginForm.setValue({ email: 'test@example.com', password: 'Pass1!' });

    component.onSubmit();
    tick();

    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  }));

  it('should set isLoading to false after successful login', fakeAsync(() => {
    authServiceSpy.login.and.returnValue(of(mockLoginSuccess));
    spyOn(router, 'navigateByUrl');
    component.loginForm.setValue({ email: 'test@example.com', password: 'Pass1!' });

    component.onSubmit();
    tick();

    expect(component.isLoading).toBeFalse();
  }));

  // ─── Submit — Failure ─────────────────────────────────────────────────────

  it('should display error message on 401 response', fakeAsync(() => {
    const httpError = new HttpErrorResponse({
      error: { success: false, message: 'Email ou senha incorretos.' },
      status: 401
    });
    authServiceSpy.login.and.returnValue(throwError(() => httpError));
    errorHandlerSpy.handleHttpError.and.returnValue('Email ou senha incorretos.');

    component.loginForm.setValue({ email: 'test@example.com', password: 'wrong' });
    component.onSubmit();
    tick();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('Email ou senha incorretos.');
    expect(component.isLoading).toBeFalse();
  }));

  it('should NOT call authService.login when form is invalid', () => {
    component.onSubmit();
    expect(authServiceSpy.login).not.toHaveBeenCalled();
  });

  it('should mark all fields as touched when submitting invalid form', () => {
    component.onSubmit();
    expect(component.emailControl?.touched).toBeTrue();
    expect(component.passwordControl?.touched).toBeTrue();
  });

  // ─── returnUrl ────────────────────────────────────────────────────────────

  it('should navigate to returnUrl after successful login', fakeAsync(() => {
    authServiceSpy.login.and.returnValue(of(mockLoginSuccess));
    const navigateSpy = spyOn(router, 'navigateByUrl');
    (component as any).returnUrl = '/dashboard/settings';
    component.loginForm.setValue({ email: 'test@example.com', password: 'Pass1!' });

    component.onSubmit();
    tick();

    expect(navigateSpy).toHaveBeenCalledWith('/dashboard/settings');
  }));
});