import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { guestGuard } from './guest.guard';
import { AuthService } from '../services/auth.service';

describe('guestGuard', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = {} as RouterStateSnapshot;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree', 'navigate']);
    routerSpy.createUrlTree.and.returnValue({ toString: () => '/dashboard' } as any);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });
  });

  function runGuard() {
    return TestBed.runInInjectionContext(() =>
      guestGuard(mockRoute, mockState)
    );
  }

  it('should return true when user is NOT authenticated (guest)', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);
    expect(runGuard()).toBeTrue();
  });

  it('should redirect to /dashboard when user IS authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    runGuard();
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should return a UrlTree (not true) when authenticated', () => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    const result = runGuard();
    expect(result).not.toBeTrue();
  });
});