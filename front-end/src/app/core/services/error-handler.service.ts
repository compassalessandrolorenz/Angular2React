import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  /**
   * Extracts a human-readable error message from an HttpErrorResponse.
   * Handles both client-side (network) errors and server-side API errors.
   */
  handleHttpError(error: HttpErrorResponse): string {
    if (error.error instanceof ErrorEvent) {
      // Client-side / network error
      return `Network error: ${error.error.message}`;
    }

    // Server-side error — backend returns { success: false, message: '...' }
    const serverMessage = error.error?.message;
    if (serverMessage && typeof serverMessage === 'string') {
      return serverMessage;
    }

    switch (error.status) {
      case 400:
        return 'Bad request. Please check your input and try again.';
      case 401:
        return 'Invalid credentials. Please check your email and password.';
      case 404:
        return 'The requested resource was not found.';
      case 500:
        return 'Server error. Please try again later.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  }
}