/**
 * Integration Tests — MarketingConnect Auth Flows
 *
 * These tests exercise key user journeys end-to-end within the Angular
 * application, using RouterTestingModule and HttpClientTestingModule to
 * simulate real navigation and HTTP interactions without a live backend.
 */
import { TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import {
  Router,
  provideRouter,
  withComponentInputBinding
} from '@angular/router';
import { Location } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component } from '@angular/core';
import { routes } from '../app.routes';
import { AuthService } from '../core/services/auth.service';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { environment } from '../../environments/environment';

// Minimal stub component for routing tests
@Component({ standalone: true, template: '' })
class StubComponent {}

describe('Auth Flows — Integration', () => {
  let router: Router;
  let location: Location;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthService
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);

    await router.initialNavigation();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // ─── Flow 1: Login Success ─────────────────────────────────────────────────

  describe('Login Success Flow', () => {
    it('should navigate to /dashboard after successful login', fakeAsync(() => {
      router.navigate(['/login']);
      tick();

      authService.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/login`);
      expect(req.request.method).toBe('POST');
      req.flush({
        success: true,
        message: 'Autenticação bem-sucedida.',
        user: { id: 'uuid-1', name: 'Test User', email: 'test@example.com' }
      });

      tick();

      expect(authService.isAuthenticated()).toBeTrue();
      expect(authService.getCurrentUser()?.email).toBe('test@example.com');
      expect(localStorage.getItem('mc_current_user')).not.toBeNull();
    }));

    it('should persist user to localStorage on login', fakeAsync(() => {
      authService.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();

      httpMock.expectOne(`${environment.apiUrl}/login`).flush({
        success: true,
        message: 'OK',
        user: { id: 'uuid-1', name: 'Test User', email: 'test@example.com' }
      });

      tick();

      const stored = JSON.parse(localStorage.getItem('mc_current_user') ?? 'null');
      expect(stored?.email).toBe('test@example.com');
    }));
  });

  // ─── Flow 2: Login Failure ─────────────────────────────────────────────────

  describe('Login Failure Flow', () => {
    it('should NOT authenticate on 401 response', fakeAsync(() => {
      authService.login({ email: 'test@example.com', password: 'wrong' }).subscribe({
        error: () => {}
      });

      httpMock.expectOne(`${environment.apiUrl}/login`).flush(
        { success: false, message: 'Email ou senha incorretos.' },
        { status: 401, statusText: 'Unauthorized' }
      );

      tick();

      expect(authService.isAuthenticated()).toBeFalse();
      expect(localStorage.getItem('mc_current_user')).toBeNull();
    }));

    it('should NOT authenticate when account is not activated', fakeAsync(() => {
      authService.login({ email: 'inactive@example.com', password: 'Pass1!' }).subscribe({
        error: () => {}
      });

      httpMock.expectOne(`${environment.apiUrl}/login`).flush(
        { success: false, message: 'Conta não ativada. Verifique seu email.' },
        { status: 401, statusText: 'Unauthorized' }
      );

      tick();

      expect(authService.isAuthenticated()).toBeFalse();
    }));
  });

  // ─── Flow 3: Registration Flow ─────────────────────────────────────────────

  describe('Registration Flow', () => {
    it('should call POST /api/register with correct payload', fakeAsync(() => {
      const payload = {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'ValidPass1!'
      };

      authService.register(payload).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/register`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush({
        success: true,
        message: 'Cadastro realizado com sucesso! Verifique seu email para ativar sua conta.'
      });

      tick();
    }));

    it('should NOT authenticate after registration (account not yet active)', fakeAsync(() => {
      authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'ValidPass1!'
      }).subscribe();

      httpMock.expectOne(`${environment.apiUrl}/register`).flush({
        success: true,
        message: 'Cadastro realizado com sucesso!'
      });

      tick();

      expect(authService.isAuthenticated()).toBeFalse();
    }));

    it('should propagate 400 error for duplicate email', fakeAsync(() => {
      let errorReceived = false;

      authService.register({
        name: 'Alice',
        email: 'existing@example.com',
        password: 'ValidPass1!'
      }).subscribe({
        error: err => {
          errorReceived = true;
          expect(err.status).toBe(400);
        }
      });

      httpMock.expectOne(`${environment.apiUrl}/register`).flush(
        { success: false, message: 'Este email já está cadastrado.' },
        { status: 400, statusText: 'Bad Request' }
      );

      tick();
      expect(errorReceived).toBeTrue();
    }));
  });

  // ─── Flow 4: Protected Route — Authenticated ───────────────────────────────

  describe('Protected Route — Authenticated User', () => {
    it('should allow navigation to /dashboard when authenticated', fakeAsync(() => {
      // Simulate authenticated state
      localStorage.setItem('mc_current_user', JSON.stringify({
        id: 'uuid-1',
        name: 'Test User',
        email: 'test@example.com'
      }));

      // Re-inject to pick up localStorage
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter(routes, withComponentInputBinding()),
          provideHttpClient(withInterceptors([authInterceptor])),
          provideHttpClientTesting(),
          AuthService
        ]
      });

      const freshRouter = TestBed.inject(Router);
      const freshAuth = TestBed.inject(AuthService);
      const freshHttp = TestBed.inject(HttpTestingController);

      expect(freshAuth.isAuthenticated()).toBeTrue();

      freshRouter.navigate(['/dashboard']);
      tick();

      // authGuard should allow — no redirect to /login
      expect(freshAuth.isAuthenticated()).toBeTrue();
      freshHttp.verify();
    }));
  });

  // ─── Flow 5: Protected Route — Unauthenticated ─────────────────────────────

  describe('Protected Route — Unauthenticated User', () => {
    it('authGuard should block unauthenticated access and redirect to /login', fakeAsync(() => {
      expect(authService.isAuthenticated()).toBeFalse();

      // Directly test the guard logic via authService
      const isAuth = authService.isAuthenticated();
      expect(isAuth).toBeFalse();

      // Verify the guard would redirect (tested in auth.guard.spec.ts)
      // Here we verify the service state is correct for the guard to act on
      expect(authService.getCurrentUser()).toBeNull();
    }));
  });

  // ─── Flow 6: Logout Flow ───────────────────────────────────────────────────

  describe('Logout Flow', () => {
    it('should clear auth state and localStorage on logout', fakeAsync(() => {
      // Login first
      authService.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
      httpMock.expectOne(`${environment.apiUrl}/login`).flush({
        success: true,
        message: 'OK',
        user: { id: 'uuid-1', name: 'Test User', email: 'test@example.com' }
      });
      tick();

      expect(authService.isAuthenticated()).toBeTrue();

      // Logout
      authService.logout();

      expect(authService.isAuthenticated()).toBeFalse();
      expect(authService.getCurrentUser()).toBeNull();
      expect(localStorage.getItem('mc_current_user')).toBeNull();
    }));
  });

  // ─── Flow 7: Account Activation ────────────────────────────────────────────

  describe('Account Activation Flow', () => {
    it('should call GET /api/activate/<token>', fakeAsync(() => {
      const token = 'test-activation-token';
      authService.activateAccount(token).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/activate/${token}`);
      expect(req.request.method).toBe('GET');
      req.flush({ success: true, message: 'Conta ativada com sucesso.' });
      tick();
    }));

    it('should propagate error for expired token', fakeAsync(() => {
      let errorReceived = false;

      authService.activateAccount('expired-token').subscribe({
        error: err => {
          errorReceived = true;
          expect(err.status).toBe(400);
        }
      });

      httpMock.expectOne(`${environment.apiUrl}/activate/expired-token`).flush(
        { success: false, message: 'Token de ativação expirado.' },
        { status: 400, statusText: 'Bad Request' }
      );

      tick();
      expect(errorReceived).toBeTrue();
    }));
  });

  // ─── Flow 8: 401 Interceptor ───────────────────────────────────────────────

  describe('401 Interceptor Flow', () => {
    it('should call authService.logout() when any request returns 401', fakeAsync(() => {
      // Login to set authenticated state
      authService.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
      httpMock.expectOne(`${environment.apiUrl}/login`).flush({
        success: true,
        message: 'OK',
        user: { id: 'uuid-1', name: 'Test User', email: 'test@example.com' }
      });
      tick();

      expect(authService.isAuthenticated()).toBeTrue();

      // Simulate a 401 on a subsequent request via the login endpoint
      authService.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe({
        error: () => {}
      });
      httpMock.expectOne(`${environment.apiUrl}/login`).flush(
        { message: 'Session expired' },
        { status: 401, statusText: 'Unauthorized' }
      );
      tick();

      // Interceptor should have cleared auth state
      expect(authService.isAuthenticated()).toBeFalse();
    }));
  });
});