import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = (url: string): RouterStateSnapshot =>
    ({ url } as RouterStateSnapshot);

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree', 'navigate']);
    routerSpy.createUrlTree.and.returnValue({ toString: () => '/login' } as any);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });
  });

  function runGuard(url = '/dashboard') {
    return TestBed.runInInjectionContext(() =>
      authGuard(mockRoute, mockState(url))
    );
  }

  it('should return true when user is authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    expect(runGuard()).toBeTrue();
  });

  it('should redirect to /login when user is not authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);
    runGuard('/dashboard');
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(
      ['/login'],
      { queryParams: { returnUrl: '/dashboard' } }
    );
  });

  it('should preserve the attempted URL as returnUrl query param', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);
    runGuard('/dashboard/settings');
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(
      ['/login'],
      { queryParams: { returnUrl: '/dashboard/settings' } }
    );
  });

  it('should return a UrlTree (not true) when unauthenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);
    const result = runGuard();
    expect(result).not.toBeTrue();
  });
});