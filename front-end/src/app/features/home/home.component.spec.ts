import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';
import { HomeComponent } from './home.component';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

const MOCK_USER: User = { id: 'uuid-1', name: 'Alice', email: 'alice@example.com' };

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let currentUserSubject: BehaviorSubject<User | null>;
  let router: Router;

  beforeEach(async () => {
    currentUserSubject = new BehaviorSubject<User | null>(null);
    authServiceSpy = jasmine.createSpyObj('AuthService', ['logout'], {
      currentUser$: currentUserSubject.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [HomeComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authServiceSpy }]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('when user is NOT authenticated', () => {
    beforeEach(() => {
      currentUserSubject.next(null);
      fixture.detectChanges();
    });

    it('should set isAuthenticated to false', () => {
      expect(component.isAuthenticated).toBeFalse();
    });

    it('should set currentUser to null', () => {
      expect(component.currentUser).toBeNull();
    });

    it('should show Login and Register links', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('a[routerLink="/login"]')).toBeTruthy();
      expect(compiled.querySelector('a[routerLink="/register"]')).toBeTruthy();
    });

    it('should show CTA buttons in hero section', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.cta-buttons')).toBeTruthy();
    });

    it('should NOT show welcome message', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.welcome-message')).toBeFalsy();
    });
  });

  describe('when user IS authenticated', () => {
    beforeEach(() => {
      currentUserSubject.next(MOCK_USER);
      fixture.detectChanges();
    });

    it('should set isAuthenticated to true', () => {
      expect(component.isAuthenticated).toBeTrue();
    });

    it('should set currentUser to the authenticated user', () => {
      expect(component.currentUser).toEqual(MOCK_USER);
    });

    it('should show welcome message with user name', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const welcome = compiled.querySelector('.welcome-message');
      expect(welcome?.textContent).toContain('Alice');
    });

    it('should show Logout button', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const logoutBtn = compiled.querySelector('button');
      expect(logoutBtn?.textContent?.trim()).toBe('Logout');
    });

    it('should NOT show guest CTA buttons', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.cta-buttons')).toBeFalsy();
    });
  });

  describe('logout()', () => {
    it('should call authService.logout()', () => {
      component.logout();
      expect(authServiceSpy.logout).toHaveBeenCalled();
    });

    it('should navigate to /login after logout', () => {
      const navigateSpy = spyOn(router, 'navigate');
      component.logout();
      expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    });
  });

  it('should unsubscribe on destroy', () => {
    const unsubSpy = spyOn((component as any).subscription, 'unsubscribe');
    component.ngOnDestroy();
    expect(unsubSpy).toHaveBeenCalled();
  });
});