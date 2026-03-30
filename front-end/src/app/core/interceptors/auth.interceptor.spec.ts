import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['logout', 'isAuthenticated']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should add Content-Type: application/json header to requests', () => {
    httpClient.get('/api/test').subscribe();

    const req = httpMock.expectOne('/api/test');
    expect(req.request.headers.get('Content-Type')).toBe('application/json');
    req.flush({});
  });

  it('should call authService.logout() and navigate to /login on 401', () => {
    httpClient.get('/api/protected').subscribe({
      error: () => {}
    });

    const req = httpMock.expectOne('/api/protected');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should NOT call logout on non-401 errors', () => {
    httpClient.get('/api/resource').subscribe({
      error: () => {}
    });

    const req = httpMock.expectOne('/api/resource');
    req.flush({ message: 'Not Found' }, { status: 404, statusText: 'Not Found' });

    expect(authServiceSpy.logout).not.toHaveBeenCalled();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should propagate the error after handling 401', done => {
    httpClient.get('/api/protected').subscribe({
      next: () => fail('should have errored'),
      error: err => {
        expect(err.status).toBe(401);
        done();
      }
    });

    httpMock.expectOne('/api/protected').flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' }
    );
  });

  it('should pass through successful responses unmodified', done => {
    const mockData = { id: 1, name: 'Test' };
    httpClient.get('/api/data').subscribe(data => {
      expect(data).toEqual(mockData);
      done();
    });

    httpMock.expectOne('/api/data').flush(mockData);
  });
});