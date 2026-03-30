import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

const MOCK_USER: User = { id: 'uuid-1', name: 'Alice Smith', email: 'alice@example.com' };

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let currentUserSubject: BehaviorSubject<User | null>;
  let router: Router;

  beforeEach(async () => {
    currentUserSubject = new BehaviorSubject<User | null>(MOCK_USER);
    authServiceSpy = jasmine.createSpyObj('AuthService', ['logout'], {
      currentUser$: currentUserSubject.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [DashboardComponent, RouterTestingModule],
      providers: [{ provide: AuthService, useValue: authServiceSpy }]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ─── User Data ────────────────────────────────────────────────────────────

  it('should display the current user name in the topbar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.page-subtitle')?.textContent).toContain('Alice Smith');
  });

  it('should display the user avatar initial', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.user-avatar')?.textContent?.trim()).toBe('A');
  });

  it('should display the user email in the sidebar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.user-email')?.textContent).toContain('alice@example.com');
  });

  it('should update displayed user when currentUser$ emits new value', () => {
    const newUser: User = { id: 'uuid-2', name: 'Bob Jones', email: 'bob@example.com' };
    currentUserSubject.next(newUser);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.page-subtitle')?.textContent).toContain('Bob Jones');
  });

  // ─── Feature Cards ────────────────────────────────────────────────────────

  it('should render all 6 feature cards', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const cards = compiled.querySelectorAll('.feature-card');
    expect(cards.length).toBe(6);
  });

  it('should render feature card titles', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const titles = Array.from(compiled.querySelectorAll('.card-title')).map(
      el => el.textContent?.trim()
    );
    expect(titles).toContain('Campaigns');
    expect(titles).toContain('Analytics');
    expect(titles).toContain('Contacts');
  });

  it('featureCards should have 6 items', () => {
    expect(component.featureCards.length).toBe(6);
  });

  // ─── Stats ────────────────────────────────────────────────────────────────

  it('should render 4 stat cards', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const stats = compiled.querySelectorAll('.stat-card');
    expect(stats.length).toBe(4);
  });

  // ─── Logout ───────────────────────────────────────────────────────────────

  it('should call authService.logout() when logout button clicked', () => {
    component.logout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('should navigate to /login after logout', () => {
    const navigateSpy = spyOn(router, 'navigate');
    component.logout();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  // ─── trackByTitle ─────────────────────────────────────────────────────────

  it('trackByTitle should return the card title', () => {
    expect(component.trackByTitle(0, { title: 'Campaigns' })).toBe('Campaigns');
  });

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  it('should unsubscribe on destroy', () => {
    const unsubSpy = spyOn((component as any).subscription, 'unsubscribe');
    component.ngOnDestroy();
    expect(unsubSpy).toHaveBeenCalled();
  });
});