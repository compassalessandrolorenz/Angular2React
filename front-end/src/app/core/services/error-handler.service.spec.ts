import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandlerService } from './error-handler.service';

describe('ErrorHandlerService', () => {
  let service: ErrorHandlerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ErrorHandlerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return network error message for client-side ErrorEvent', () => {
    const errorEvent = new ErrorEvent('network', { message: 'Connection refused' });
    const error = new HttpErrorResponse({ error: errorEvent });
    expect(service.handleHttpError(error)).toBe('Network error: Connection refused');
  });

  it('should return server message from error body when present', () => {
    const error = new HttpErrorResponse({
      error: { success: false, message: 'Email ou senha incorretos.' },
      status: 401
    });
    expect(service.handleHttpError(error)).toBe('Email ou senha incorretos.');
  });

  it('should return fallback message for 400 when no server message', () => {
    const error = new HttpErrorResponse({ error: {}, status: 400 });
    expect(service.handleHttpError(error)).toBe('Bad request. Please check your input and try again.');
  });

  it('should return fallback message for 401 when no server message', () => {
    const error = new HttpErrorResponse({ error: {}, status: 401 });
    expect(service.handleHttpError(error)).toBe('Invalid credentials. Please check your email and password.');
  });

  it('should return fallback message for 404', () => {
    const error = new HttpErrorResponse({ error: {}, status: 404 });
    expect(service.handleHttpError(error)).toBe('The requested resource was not found.');
  });

  it('should return fallback message for 500', () => {
    const error = new HttpErrorResponse({ error: {}, status: 500 });
    expect(service.handleHttpError(error)).toBe('Server error. Please try again later.');
  });

  it('should return generic message for unknown status codes', () => {
    const error = new HttpErrorResponse({ error: {}, status: 503 });
    expect(service.handleHttpError(error)).toBe('An unexpected error occurred. Please try again.');
  });
});