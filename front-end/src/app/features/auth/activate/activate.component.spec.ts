import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivateComponent } from './activate.component';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorHandlerService } from '../../../core/services/error-handler.service';

describe('ActivateComponent', () => {
  let component: ActivateComponent;
  let fixture: ComponentFixture<ActivateComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let errorHandlerSpy: jasmine.SpyObj<ErrorHandlerService>;

  function createComponent(token: string | null) {
    return TestBed.configureTestingModule({
      imports: [ActivateComponent, RouterTestingModule],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: ErrorHandlerService, useValue: errorHandlerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => token } } }
        }
      ]
    }).compileComponents();
  }

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['activateAccount']);
    errorHandlerSpy = jasmine.createSpyObj('ErrorHandlerService', ['handleHttpError']);
  });

  describe('when token is present', () => {
    beforeEach(async () => {
      await createComponent('valid-token-uuid');
      fixture = TestBed.createComponent(ActivateComponent);
      component = fixture.componentInstance;
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should start in loading state', () => {
      authServiceSpy.activateAccount.and.returnValue(of({ success: true, message: 'OK' }));
      // Before detectChanges, state is still 'loading'
      expect(component.state).toBe('loading');
    });

    it('should call activateAccount with the token from route', () => {
      authServiceSpy.activateAccount.and.returnValue(
        of({ success: true, message: 'Conta ativada com sucesso.' })
      );
      fixture.detectChanges();
      expect(authServiceSpy.activateAccount).toHaveBeenCalledWith('valid-token-uuid');
    });

    it('should set state to success on successful activation', () => {
      authServiceSpy.activateAccount.and.returnValue(
        of({ success: true, message: 'Conta ativada com sucesso.' })
      );
      fixture.detectChanges();
      expect(component.state).toBe('success');
      expect(component.message).toBe('Conta ativada com sucesso.');
    });

    it('should render success panel when state is success', () => {
      authServiceSpy.activateAccount.and.returnValue(
        of({ success: true, message: 'Conta ativada com sucesso.' })
      );
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.state-success')).toBeTruthy();
      expect(compiled.querySelector('a[routerLink="/login"]')).toBeTruthy();
    });

    it('should set state to error when activation fails with 400', () => {
      const httpError = new HttpErrorResponse({
        error: { success: false, message: 'Token de ativação inválido.' },
        status: 400
      });
      authServiceSpy.activateAccount.and.returnValue(throwError(() => httpError));
      errorHandlerSpy.handleHttpError.and.returnValue('Token de ativação inválido.');

      fixture.detectChanges();

      expect(component.state).toBe('error');
      expect(component.message).toBe('Token de ativação inválido.');
    });

    it('should render error panel when state is error', () => {
      const httpError = new HttpErrorResponse({ error: {}, status: 400 });
      authServiceSpy.activateAccount.and.returnValue(throwError(() => httpError));
      errorHandlerSpy.handleHttpError.and.returnValue('Token inválido.');

      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.state-error')).toBeTruthy();
      expect(compiled.querySelector('a[routerLink="/register"]')).toBeTruthy();
    });

    it('should set state to error when response has success: false', () => {
      authServiceSpy.activateAccount.and.returnValue(
        of({ success: false, message: 'Token de ativação expirado.' })
      );
      fixture.detectChanges();
      expect(component.state).toBe('error');
      expect(component.message).toBe('Token de ativação expirado.');
    });
  });

  describe('when token is missing', () => {
    beforeEach(async () => {
      await createComponent(null);
      fixture = TestBed.createComponent(ActivateComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('should set state to error when no token in route', () => {
      expect(component.state).toBe('error');
      expect(component.message).toBe('No activation token provided.');
    });

    it('should NOT call activateAccount when token is missing', () => {
      expect(authServiceSpy.activateAccount).not.toHaveBeenCalled();
    });
  });
});