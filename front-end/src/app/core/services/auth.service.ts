import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, LoginRequest, RegisterRequest, ApiResponse } from '../models/user.model';

const STORAGE_KEY = 'mc_current_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private readonly currentUserSubject = new BehaviorSubject<User | null>(
    AuthService.loadUserFromStorage()
  );

  /** Observable stream of the currently authenticated user (null if unauthenticated). */
  readonly currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  /** Observable boolean stream: true when a user is authenticated. */
  readonly isAuthenticated$: Observable<boolean> = this.currentUser$.pipe(
    map(user => user !== null)
  );

  // ─── Private helpers ──────────────────────────────────────────────────────

  private static loadUserFromStorage(): User | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  private persistUser(user: User): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private clearUser(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.currentUserSubject.next(null);
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Authenticates the user against POST /api/login.
   * On success, persists the user object to localStorage and updates the auth stream.
   */
  login(credentials: LoginRequest): Observable<ApiResponse<User>> {
    return this.http
      .post<ApiResponse<User>>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          if (response.success && response.user) {
            this.persistUser(response.user);
          }
        })
      );
  }

  /**
   * Registers a new user against POST /api/register.
   * Does NOT authenticate — user must activate their account first.
   */
  register(data: RegisterRequest): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/register`, data);
  }

  /**
   * Activates an account via GET /api/activate/<token>.
   */
  activateAccount(token: string): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(`${this.apiUrl}/activate/${token}`);
  }

  /**
   * Clears the authenticated session (localStorage + BehaviorSubject).
   */
  logout(): void {
    this.clearUser();
  }

  /**
   * Synchronous check — safe to use in guards.
   */
  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  /**
   * Returns the current user snapshot synchronously.
   */
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
}