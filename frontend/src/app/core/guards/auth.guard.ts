/**
 * DocuMind — Auth Guard (Functional)
 *
 * Prevents unauthenticated users from accessing protected routes.
 * Redirects to /login if no valid token is found.
 */

import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (auth.isAuthenticated()) {
        return true;
    }

    router.navigate(['/login']);
    return false;
};
