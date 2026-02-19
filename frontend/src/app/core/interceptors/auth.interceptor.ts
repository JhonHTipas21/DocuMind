/**
 * DocuMind — JWT Auth Interceptor (Functional)
 *
 * Attaches the JWT access token as a Bearer header to all
 * outgoing HTTP requests. Skips auth/token endpoints.
 */

import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);

    // Skip token endpoints to avoid circular deps
    if (req.url.includes('/auth/token')) {
        return next(req);
    }

    const token = auth.getAccessToken();

    if (token) {
        const cloned = req.clone({
            setHeaders: { Authorization: `Bearer ${token}` },
        });
        return next(cloned);
    }

    return next(req);
};
