import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Functional HTTP interceptor that:
 * 1. Attaches Content-Type: application/json to every outgoing request.
 * 2. Handles 401 Unauthorized responses globally by clearing auth state
 *    and redirecting the user to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  const clonedReq = req.clone({
    setHeaders: {
      'Content-Type': 'application/json'
    }
  });

  return next(clonedReq).pipe(
    catchError(error => {
      if (error.status === 401) {
        authService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};