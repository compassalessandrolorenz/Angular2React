import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { User, ApiResponse } from '../models/user.model';

const MOCK_USER: User = { id: 'uuid-1', name: 'Test User', email: 'test@example.com' };

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // ─── Creation ─────────────────────────────────────────────────────────────

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start unauthenticated when localStorage is empty', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.getCurrentUser()).toBeNull();
  });

  it('should restore user from localStorage on initialization', () => {
    // Reset the module so the service constructor re-runs with the pre-seeded localStorage
    TestBed.resetTestingModule();
    localStorage.setItem('mc_current_user', JSON.stringify(MOCK_USER));
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    const restoredService = TestBed.inject(AuthService);
    expect(restoredService.isAuthenticated()).toBeTrue();
    expect(restoredService.getCurrentUser()).toEqual(MOCK_USER);
    TestBed.inject(HttpTestingController).verify();
  });

  // ─── login() ──────────────────────────────────────────────────────────────

  it('should POST to /api/login with credentials', () => {
    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@example.com', password: 'Pass1!' });
    req.flush({ success: true, message: 'OK', user: MOCK_USER });
  });

  it('should persist user to localStorage on successful login', () => {
    const mockResponse: ApiResponse<User> = {
      success: true,
      message: 'Autenticação bem-sucedida.',
      user: MOCK_USER
    };

    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe(response => {
      expect(response.success).toBeTrue();
      expect(response.user).toEqual(MOCK_USER);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/login`);
    req.flush(mockResponse);

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.getCurrentUser()).toEqual(MOCK_USER);
    expect(localStorage.getItem('mc_current_user')).toBe(JSON.stringify(MOCK_USER));
  });

  it('should update currentUser$ stream on successful login', done => {
    const mockResponse: ApiResponse<User> = {
      success: true,
      message: 'OK',
      user: MOCK_USER
    };

    service.currentUser$.subscribe(user => {
      if (user !== null) {
        expect(user).toEqual(MOCK_USER);
        done();
      }
    });

    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/login`).flush(mockResponse);
  });

  it('should propagate 401 error on failed login', done => {
    service.login({ email: 'test@example.com', password: 'wrong' }).subscribe({
      next: () => fail('should have errored'),
      error: err => {
        expect(err.status).toBe(401);
        done();
      }
    });

    httpMock.expectOne(`${environment.apiUrl}/login`).flush(
      { success: false, message: 'Email ou senha incorretos.' },
      { status: 401, statusText: 'Unauthorized' }
    );
  });

  it('should NOT persist user when login response has success: false', () => {
    // Backend returns 200 but success: false (edge case)
    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/login`).flush({
      success: false,
      message: 'Conta não ativada.'
    });

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('mc_current_user')).toBeNull();
  });

  // ─── register() ───────────────────────────────────────────────────────────

  it('should POST to /api/register with registration data', () => {
    service.register({ name: 'Alice', email: 'alice@example.com', password: 'Pass1!' }).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/register`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Alice', email: 'alice@example.com', password: 'Pass1!' });
    req.flush({ success: true, message: 'Cadastro realizado com sucesso!' });
  });

  it('should propagate 400 error on failed registration', done => {
    service.register({ name: 'Alice', email: 'existing@example.com', password: 'Pass1!' }).subscribe({
      next: () => fail('should have errored'),
      error: err => {
        expect(err.status).toBe(400);
        done();
      }
    });

    httpMock.expectOne(`${environment.apiUrl}/register`).flush(
      { success: false, message: 'Este email já está cadastrado.' },
      { status: 400, statusText: 'Bad Request' }
    );
  });

  // ─── activateAccount() ────────────────────────────────────────────────────

  it('should GET /api/activate/<token>', () => {
    const token = 'test-token-uuid';
    service.activateAccount(token).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/activate/${token}`);
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'Conta ativada com sucesso.' });
  });

  it('should propagate 400 error for invalid activation token', done => {
    service.activateAccount('invalid-token').subscribe({
      next: () => fail('should have errored'),
      error: err => {
        expect(err.status).toBe(400);
        done();
      }
    });

    httpMock.expectOne(`${environment.apiUrl}/activate/invalid-token`).flush(
      { success: false, message: 'Token de ativação inválido.' },
      { status: 400, statusText: 'Bad Request' }
    );
  });

  // ─── logout() ─────────────────────────────────────────────────────────────

  it('should clear user state and localStorage on logout', () => {
    // Manually set authenticated state
    localStorage.setItem('mc_current_user', JSON.stringify(MOCK_USER));
    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/login`).flush({
      success: true,
      message: 'OK',
      user: MOCK_USER
    });

    service.logout();

    expect(service.isAuthenticated()).toBeFalse();
    expect(service.getCurrentUser()).toBeNull();
    expect(localStorage.getItem('mc_current_user')).toBeNull();
  });

  it('should emit null on currentUser$ after logout', done => {
    // BehaviorSubject emission sequence:
    //   #1 → null  (initial value on subscribe)
    //   #2 → MOCK_USER  (after login flush)
    //   #3 → null  (after logout)
    let emitCount = 0;
    service.currentUser$.subscribe(user => {
      emitCount++;
      if (emitCount === 3) {
        expect(user).toBeNull();
        done();
      }
    });

    // Trigger login first
    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/login`).flush({
      success: true,
      message: 'OK',
      user: MOCK_USER
    });

    service.logout();
  });

  // ─── isAuthenticated$  ────────────────────────────────────────────────────

  it('isAuthenticated$ should emit false initially', done => {
    service.isAuthenticated$.subscribe(val => {
      expect(val).toBeFalse();
      done();
    });
  });

  it('isAuthenticated$ should emit true after successful login', done => {
    let count = 0;
    service.isAuthenticated$.subscribe(val => {
      count++;
      if (count === 2) {
        expect(val).toBeTrue();
        done();
      }
    });

    service.login({ email: 'test@example.com', password: 'Pass1!' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/login`).flush({
      success: true,
      message: 'OK',
      user: MOCK_USER
    });
  });
});